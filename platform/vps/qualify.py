"""Synthetic-only qualification via stdin in the API container, outside user traffic."""
import asyncio
import json
import math
import os
import re
import statistics
import sys
import time
from pathlib import Path
from urllib.parse import urlsplit

import httpx
import api
import rag

clock = time.monotonic
samples = {}


def measure(label, start):
    samples.setdefault(label, []).append(round(1000 * (clock() - start), 1))


def summary(values):
    return {"n": len(values), "first": values[0], "median": round(statistics.median(values), 2),
            "p95": sorted(values)[math.ceil(.95 * len(values)) - 1]}


def guard():
    available = int(re.search(r"MemAvailable:\s+(\d+)", Path("/proc/meminfo").read_text())[1])
    if available < 1024**2:
        raise RuntimeError("Less than 1 GiB available")
    pressure = Path("/proc/pressure/memory")
    if pressure.exists() and float(re.search(r"full avg10=([\d.]+)", pressure.read_text())[1]) > 1:
        raise RuntimeError("Memory pressure")


def score(truth, predicted, counters):
    counters[0] += len(truth & predicted)
    counters[1] += len(predicted - truth)
    counters[2] += len(truth - predicted)


def prf(counts):
    tp, fp, fn = counts
    return dict(tp=tp, fp=fp, fn=fn, precision=round(tp / max(1, tp+fp), 3),
                recall=round(tp / max(1, tp+fn), 3), f1=round(2*tp / max(1, 2*tp+fp+fn), 3))


async def run():
    data = json.load(sys.stdin)
    origin = os.environ["P4_ORIGIN"]
    headers = {"Host": urlsplit(origin).netloc, "Origin": origin}
    report = {"chat_exact": 0, "references": 0, "generated": 0, "fallback": 0, "load": []}
    rules, proposed = [0]*3, [0]*3
    registry = {r["id"]: r for r in (await api.engine("import"))["records"]}

    async with httpx.AsyncClient(base_url="http://127.0.0.1:8000", headers=headers,
                                 trust_env=False, timeout=36) as client:
        async def post(path, payload, label):
            guard()
            t = clock()
            r = await client.post("/api/"+path, json=payload)
            r.raise_for_status()
            measure(label, t)
            return r.json()

        async def check():
            guard()
            state = (await client.get("/api/health")).raise_for_status().json()
            if not all(state[k] for k in ("database", "model", "ocr")):
                raise RuntimeError("Service unavailable")

        await check()
        for col, lang in [(1, "fr"), (2, "en")]:
            previous = {}
            for row in data["chat"]:
                ident, _, _, expected, facts, *parent = row
                if any(concept.startswith("human:") for concept in expected):
                    # These frozen cases now require abstention at the recruiter boundary.
                    assert all(concept.startswith("human:") for concept in expected)
                    expected, facts = [], []
                q = dict(language=lang, consent=True, question=row[col], history=[previous[k] for k in parent])
                previous[ident] = q["question"]
                start = clock()
                result = await post("chat", q, "chat_ms")
                items = result["items"]
                assert result["mode"] == "rules"
                assert not items or expected
                if ident in ("ats", "employer"):
                    metrics = {}
                    generated = await rag.compose(api.Query(**q), items, metrics)
                    measure("enriched_ms", start)
                    report["generated"] += int(generated)
                    if "ttft" in metrics:
                        samples.setdefault("ttft_ms", []).append(round(1000*metrics["ttft"], 2))
                    if metrics.get("tps"):
                        samples.setdefault("tokens_per_second", []).append(round(metrics["tps"], 2))
                text = " ".join(i["text"] for i in items)
                report["chat_exact"] += int(sorted(expected) == sorted(i["concept_id"] for i in items)
                                             and all(re.search(p, text, re.I) for p in facts))
                for i in items:
                    record = registry[i["id"]]
                    assert "fiche" not in record
                    assert record["publication_status"] == "approved_public"
                    assert record["language"] == lang and record["content"] == i["quote"]
                    assert record["source_id"] == i["source_id"] and record["source_locator"] == i["source_locator"]
                    report["references"] += 1
            for row in data["offers"]:
                await asyncio.sleep(1)
                payload = dict(text=row[col], language=lang, consent=True)
                t = clock()
                baseline = await api.engine("match", text=row[col], language=lang)
                measure("extraction_and_rules_ms", t)
                answer = await post("match", payload, "match_ms")
                assert baseline["analysis"] == answer["analysis"]
                report["fallback"] += int(answer["fallback"])
                found = {m["requirement"]["skillId"] for m in answer["analysis"]["matches"]}
                score(set(row[3]), found, rules)
                score(set(row[3]), found | {h["skillId"] for h in answer["hints"]}, proposed)
            await check()

        for users in (1, 2, 3):
            await asyncio.sleep(2)
            start = clock()
            batch = [post("match", {"text": data["offers"][3][1], "consent": True}, "load_match_ms")]
            for index in range(users-1):
                batch.append(post("chat", {"consent": True, "question": data["chat"][index][1]}, "load_chat_ms"))
            results = await asyncio.gather(*batch)
            report["load"].append([users, round(1000*(clock()-start)), results[0]["fallback"]])
            await check()
            if results[0]["fallback"]:
                break
    report.update(rules=prf(rules), proposed=prf(proposed),
                  timings={k: summary(v) for k,v in samples.items()})
    print(json.dumps(report, indent=2))


asyncio.run(asyncio.wait_for(run(), 600))
