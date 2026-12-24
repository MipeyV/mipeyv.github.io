import asyncio
import json
import os
import struct
import time
from urllib.parse import urlsplit
from contextlib import asynccontextmanager
from typing import Annotated, Literal

import cv2
import httpx
import numpy as np
import psycopg
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from model import ROOT, URL
from psycopg.types.json import Jsonb
from pydantic import BaseModel, ConfigDict, Field
from rag import compose, enrich

cv2.setNumThreads(1)
RUNTIME = ROOT / ".runtime"
DB = psycopg.AsyncConnection
LANG = Literal["fr", "en"]
Question = Annotated[str, Field(min_length=1, max_length=400)]
LIMIT = 5 * 1024 * 1024
origin = os.getenv("P4_ORIGIN")
slots = asyncio.Semaphore(6 if origin or os.getenv("P4_CPU_PILOT") else 2)
inference = asyncio.Semaphore(1)
scans = asyncio.Semaphore(1)
matching_enabled = os.getenv("P4_MODEL", "off") != "off"
enabled = matching_enabled and os.getenv("P4_CHAT") == "generate" and not origin
# Single authenticated pilot, bounded global request budget, no client identifiers.
requests = []


class Query(BaseModel):
    consent: Literal[True] | None = None
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    question: Question
    language: LANG = "fr"
    history: list[Question] = Field(default_factory=list, max_length=5)


class Offer(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    text: str = Field(min_length=1, max_length=30000)
    language: LANG = "fr"
    consent: Literal[True]


async def pipe(args, data, timeout):
    p = await asyncio.create_subprocess_exec(*args, stdin=-1, stdout=-1, stderr=-3)
    try:
        output, _ = await asyncio.wait_for(p.communicate(data), timeout)
        if p.returncode:
            raise HTTPException(422, "processing")
        return output
    finally:
        if p.returncode is None:
            p.kill()
            await p.wait()


async def engine(action, **args):
    data = json.dumps(dict(action=action, **args)).encode()
    return json.loads(
        await pipe(["node", "--max-old-space-size=192", RUNTIME / "engine/engine.mjs"], data, 6)
    )


async def install():
    catalog = await engine("import")
    records = catalog["records"]
    counts = [
        len(records),
        len({r["concept_id"] for r in records}),
        len(catalog["sources"]),
        len({r["fiche"] for r in records if "fiche" in r}),
    ]
    if counts != [264, 132, 34, 11] or any(
        r["publication_status"] != "approved_public" for r in records
    ):
        raise ValueError("Unapproved catalog")
    async with await DB.connect(connect_timeout=3) as db:
        await db.execute(
            "CREATE TABLE IF NOT EXISTS p4_kb (id text PRIMARY KEY, entry jsonb NOT NULL)"
        )
        expected = {r["id"]: r for r in records}
        expected.update({"_" + k: catalog[k] for k in ("sources", "profile", "links")})
        current = await db.execute("SELECT id,entry FROM p4_kb")
        if dict(await current.fetchall()) == expected:
            return catalog, counts
        await db.execute("DELETE FROM p4_kb")
        async with db.cursor() as c:
            await c.executemany(
                "INSERT INTO p4_kb VALUES (%s,%s)",
                [(key, Jsonb(value)) for key, value in expected.items()],
            )
    return catalog, counts


@asynccontextmanager
async def lifespan(app):
    catalog, app.state.counts = await install()
    # An authenticated VPS session does not grant access to personal accounts.
    app.state.approved = {
        r["id"]: r for r in catalog["records"]
        if not origin or ("fiche" not in r and r["source_id"].startswith(("portfolio:", "cv:"))
                          and not r["concept_id"].startswith("human:"))
    }
    if origin:
        public = list(app.state.approved.values())
        app.state.counts = [len(public), len({r["concept_id"] for r in public}),
                            len({r["source_id"] for r in public}), 0]
        if app.state.counts != [170, 85, 18, 0]:
            raise ValueError("Unexpected recruiter catalog")
    app.state.skills = catalog["skills"]
    yield


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


def error(code, reason):
    return JSONResponse({"error": reason}, status_code=code)


@app.exception_handler(RequestValidationError)
async def validation(request, exc):
    return error(422, "invalid_input")


@app.exception_handler(HTTPException)
async def failure(request, exc):
    return error(exc.status_code, exc.detail)


@app.middleware("http")
async def local(request: Request, call_next):
    host = request.headers.get("host")
    valid = host == urlsplit(origin).netloc if origin else host in ("localhost:8765", "127.0.0.1:8765")
    expected_origin = origin or f"http://{host}"
    if not valid or request.headers.get("origin", expected_origin) != expected_origin:
        return error(403, "local_only")
    try:
        if request.url.path.startswith("/api/"):
            if request.method == "POST":
                if origin:
                    now = time.monotonic()
                    requests[:] = [t for t in requests if now - t < 60]
                    if len(requests) >= 60:
                        return error(429, "busy")
                    requests.append(now)
                maximum = LIMIT if request.url.path == "/api/ocr" else 160000
                size = int(request.headers.get("content-length", "-1"))
                if not 0 < size <= maximum or "transfer-encoding" in request.headers:
                    return error(413, "size")
                expected = "image/png" if maximum == LIMIT else "application/json"
                if request.headers.get("content-type", "").split(";")[0] != expected:
                    return error(415, "format")
            if slots.locked():
                return error(429, "busy")
            async with slots, asyncio.timeout(35):
                if request.method == "POST":
                    await asyncio.wait_for(request.body(), 5)
                response = await call_next(request)
        else:
            response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; img-src 'self' blob: data:; worker-src 'self' blob:"
        )
        return response
    except TimeoutError:
        return error(504, "timeout")
    except Exception:  # noqa: BLE001 - prevent payloads and local paths from leaking through default handlers
        return error(503, "unavailable")


async def lookup(ids):
    async with await DB.connect(connect_timeout=3) as db:
        c = await db.execute("SELECT id,entry FROM p4_kb WHERE id=ANY(%s)", (ids,))
        return dict(await c.fetchall())


async def model_available():
    llm = False
    if matching_enabled:
        try:
            async with httpx.AsyncClient(trust_env=False, timeout=1) as client:
                llm = (await client.get(URL + "/health")).is_success
        except httpx.HTTPError:
            pass
    return llm


@app.get("/api/health")
async def health():
    llm = await model_available()
    if not await lookup(["_profile"]):
        raise HTTPException(503, "knowledge")
    langs = await pipe(["tesseract", "--list-langs"], b"", 3)
    return {
        "database": True,
        "catalog": app.state.counts,
        "model": llm,
        "ocr": all(lang in langs for lang in (b"fra", b"eng")),
    }


@app.get("/api/profile")
async def profile(language: LANG = "fr"):
    data = await lookup(["_profile", "_links"])
    return {"profile": data["_profile"][language], "links": data["_links"]}


async def retrieve(query):
    if origin and query.consent is not True:
        raise HTTPException(403, "consent")
    answer = await engine("chat", **query.model_dump(exclude={"consent"}))
    if origin:
        # Apply the same boundary to direct search, follow-ups and generation.
        answer["items"] = [i for i in answer["items"] if i["id"] in app.state.approved]
        answer["suggestions"] = []
        answer["message"] = ""
        if not answer["items"]:
            answer["status"] = "abstained"
            answer["message"] = ("Je n’ai pas de source publique pour cette question."
                                 if query.language == "fr" else "I have no public source for this question.")
    records = await lookup([item["id"] for item in answer["items"]])
    for item in answer["items"]:
        record = records.get(item["id"])
        if (
            not record
            or record != app.state.approved[item["id"]]
            or record["language"] != query.language
        ):
            raise HTTPException(503, "knowledge")
        for key in (
            "concept_id",
            "source_id",
            "source_url",
            "source_locator",
            "claim_type",
            "editorial_kind",
            "evidence_ids",
            "disclosure",
        ):
            if key in record:
                item[key] = record[key]
        if origin:
            item["title"] = record["title"]
            item["text"] = record.get("summary") or record["content"]
        item["quote"] = record["content"]
    return answer


@app.post("/api/search")
async def search(query: Query):
    return await retrieve(query)


async def chat(query, use_model, metrics):
    answer = await retrieve(query)
    attempted = use_model and bool(answer["items"])
    ok = attempted and await compose(query, answer["items"], metrics)
    return dict(**answer, mode="generated" if ok else "fallback" if attempted else "rules")


@app.post("/api/chat")
async def conversation(query: Query, request: Request):
    return await connected(request, chat(query, enabled, {}))


async def connected(request, operation):
    # FastAPI has consumed the body. Wait for the ASGI disconnect event,
    # including when the client disappears during a streaming inference.
    async def disconnected():
        while (await request.receive())["type"] != "http.disconnect":
            pass

    task = asyncio.create_task(operation)
    watcher = asyncio.create_task(disconnected())
    try:
        await asyncio.wait({task, watcher}, return_when=asyncio.FIRST_COMPLETED)
        if not task.done():
            raise HTTPException(499, "cancelled")
        return await task
    finally:
        for pending in (task, watcher):
            if not pending.done():
                pending.cancel()
        await asyncio.gather(task, watcher, return_exceptions=True)


@app.post("/api/match")
async def matching(offer: Offer, request: Request):
    return await connected(request, suggest(offer))


async def suggest(offer):
    result = await engine("match", text=offer.text, language=offer.language)
    hints = None
    if matching_enabled and not inference.locked():
        async with inference:
            if not origin or await model_available():
                hints = await enrich(result["extraction"], app.state.skills, {})
    return dict(**result, hints=hints or [], fallback=hints is None)


async def recognize(data):
    if not data.startswith(b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR") or len(data) < 33:
        raise HTTPException(422, "image")
    w, h = struct.unpack(">II", data[16:24])
    if not (10 <= w <= 3200 and 10 <= h <= 3200 and w * h <= 5000000):
        raise HTTPException(413, "pixels")
    image = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_GRAYSCALE)
    if image is None:
        raise HTTPException(422, "image")
    _, binary = cv2.threshold(image, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    payload = cv2.imencode(".png", binary)[1].tobytes()
    text = await pipe(["tesseract", "stdin", "stdout", "-l", "fra+eng", "--psm", "6"], payload, 12)
    return text.decode().strip()[:30000]


@app.post("/api/ocr")
async def ocr(request: Request):
    if request.headers.get("x-ocr-consent") != "yes":
        raise HTTPException(403, "consent")
    if scans.locked():
        raise HTTPException(429, "busy")
    async with scans:
        data = await request.body()
        return {"text": await connected(request, recognize(data))}


if not origin:
    app.mount("/", StaticFiles(directory=RUNTIME / "web", html=True, check_dir=False))
