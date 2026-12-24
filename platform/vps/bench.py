"""Isolated WSL trial. No cache eviction or synthetic resource exhaustion."""
import asyncio
import io
import os
import re
import subprocess as sp
import time
from pathlib import Path

import httpx
import model
from PIL import Image, ImageDraw, ImageFont

group = Path("/sys/fs/cgroup") / Path("/proc/self/cgroup").read_text().strip().split("::")[1].lstrip("/")
clock = time.monotonic
base = "http://127.0.0.1:8765"
offer = {"text": "SQL\nConcevoir des algorithmes pour interpréter des images", "consent": True}
query = {"question": "Qui est son employeur en alternance ?"}
image = Image.new("RGB", (1700, 2100), "white")
ImageDraw.Draw(image).text((60, 120), "SQL Python", font=ImageFont.truetype("DejaVuSans.ttf", 56), fill="black")
buf = io.BytesIO()
image.save(buf, format="PNG")
args = {
    "match": {"json": offer},
    "chat": {"json": query},
    "ocr": {"content": buf.getvalue(), "headers": {"content-type": "image/png", "x-ocr-consent": "yes"}},
    "profile": {},
}


def stop(p):
    if p and p.poll() is None:
        p.terminate()
        p.wait(15)


def usage():
    return int((group / "cpu.stat").read_text().split()[1]) / 1e6


async def sample():
    peak, cpu = 0, 0
    start, prev = clock(), usage()
    try:
        while True:
            await asyncio.sleep(.25)
            total = 0
            for pid in (group / "cgroup.procs").read_text().split():
                try:
                    total += int(re.search(r"\nPss:\s+(\d+)", Path(f"/proc/{pid}/smaps_rollup").read_text())[1])
                except (OSError, TypeError):
                    pass
            peak = max(peak, total)
            now, curr = clock(), usage()
            cpu = max(cpu, (curr-prev)/(now-start))
            start, prev = now, curr
    finally:
        print("peak PSS MiB / cores", round(peak/1024), round(cpu, 2))


async def request(c, name, status=200):
    start = clock()
    r = await c.request("POST" if args[name] else "GET", "/api/"+name, **args[name])
    assert r.status_code == status, (name, r.status_code)
    data = r.json()
    if name == "chat" and status == 200:
        assert data["mode"] == "rules" and data["items"][0]["concept_id"] == "experience:applied-ml"
    if name == "ocr":
        assert "SQL" in data["text"]
    return name, round((clock()-start)*1000), data.get("fallback", status), len(data.get("hints", []))


async def batch(c, *names):
    start, cpu = clock(), usage()
    results = await asyncio.gather(*(request(c, name) for name in names))
    print("batch", results, "cores", round((usage()-cpu)/(clock()-start), 2))
    return results


async def run():
    assert len(os.sched_getaffinity(0)) == 6 and int((group/"memory.max").read_text()) == 12*2**30
    print("limits", (group/"cpu.max").read_text().strip(), (group/"memory.swap.max").read_text().strip())
    path = model.weights("large")
    server = llm = None
    async with httpx.AsyncClient(base_url=base, trust_env=False, timeout=40) as c:
        async def start_api(timeout="25"):
            start = clock()
            p = sp.Popen(["uvicorn", "api:app", "--host", "127.0.0.1", "--port", "8765",
                          "--no-access-log", "--no-proxy-headers", "--log-level", "critical"],
                         env=dict(os.environ, P4_INFERENCE_TIMEOUT=timeout))
            for _ in range(100):
                await asyncio.sleep(.1)
                try:
                    if (await c.get("/api/health")).is_success:
                        print("API ready ms", round((clock()-start)*1000))
                        return p
                except httpx.HTTPError:
                    pass
            stop(p)
            raise RuntimeError("API startup")

        monitor = asyncio.create_task(sample())
        try:
            server = await start_api()
            llm, elapsed = await asyncio.to_thread(model.launch, path, "cpu", 4)
            print("model process cold", elapsed)
            print("first", await request(c, "match"))
            print("warm", await request(c, "match"))
            print("chat ms", sorted([(await request(c, "chat"))[1] for _ in range(20)]))
            await batch(c, "chat", "match")
            await batch(c, "match", "chat", "ocr", "chat", "profile")
            await batch(c, *(["match"]*5))
            pending = asyncio.create_task(request(c, "match"))
            await asyncio.sleep(.4)
            assert not pending.done()
            print("during", await request(c, "profile"))
            pending.cancel()
            await asyncio.gather(pending, return_exceptions=True)
            await asyncio.sleep(.5)
            resumed = await request(c, "match")
            print("after cancel", resumed)
            assert resumed[2] is False
            stop(server)
            server = await start_api("0.05")
            assert (await c.get("/api/health")).json()["model"]
            timed = await request(c, "match")
            print("timeout", timed)
            assert timed[2] is True
            stop(server)
            stop(llm)
            server = await start_api()
            assert not (await c.get("/api/health")).json()["model"]
            await batch(c, "match", "chat", "ocr")
            llm, elapsed = await asyncio.to_thread(model.launch, path, "cpu", 4)
            print("restart", elapsed, await request(c, "match"))
            pg = ["pg_ctl", "-D", os.environ["PGHOST"]+"/pg", "-w"]
            sp.run(pg+["-m", "fast", "stop"], check=True)
            try:
                print("db down", (await c.get("/")).status_code, await request(c, "chat", 503))
            finally:
                sp.run(pg+["-l", os.environ["PGHOST"]+"/postgres.log", "-o",
                           "-c listen_addresses='' -k "+os.environ["PGHOST"]+" -c jit=off", "start"], check=True)
            print("db recovered", await request(c, "chat"))
            sp.run(["node", "platform/browser.mjs"], check=True)
        finally:
            monitor.cancel()
            await asyncio.gather(monitor, return_exceptions=True)
            stop(server)
            stop(llm)
            print("peak MiB", int((group/"memory.peak").read_text())//2**20, "swap", (group/"memory.swap.peak").read_text().strip())
            print((group/"memory.events").read_text())


asyncio.run(run())
