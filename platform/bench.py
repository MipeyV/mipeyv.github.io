"""Frozen paired evaluation, ASGI in process with real DB, TS runner and llama.cpp."""

import asyncio
import hashlib
import json
import math
import statistics
import subprocess
import sys
import time
from pathlib import Path

import api
import httpx
import model
from model import ROOT

corpus = (ROOT / "cases.json").read_bytes()
assert hashlib.sha256(corpus).hexdigest() == (ROOT / "cases.sha256").read_text().split()[0]
cases = json.loads(corpus)
group = Path("/sys/fs/cgroup") / Path(
    Path("/proc/self/cgroup").read_text().strip().split("::")[1]
).relative_to("/")
now = time.perf_counter


def measure(values):
    return (
        [
            round(statistics.median(values), 3),
            round(sorted(values)[math.ceil(0.95 * len(values)) - 1], 3),
        ]
        if values
        else []
    )


async def run(client, size, device, threads):
    results = {}
    seen = []
    raw = []
    metrics = []
    latency = []
    abstentions = fallback = correct = valid = attempted = 0
    original = api.chat

    async def instrumented(q, _, m):
        out = await original(q, size != "rules", m)
        metrics.append(m)
        return out

    async def request(path, **data):
        r = await client.post("/api/" + path, json=data)
        r.raise_for_status()
        return r.json()

    api.chat = instrumented
    try:
        # Measure the first request separately.
        first = [
            {"language": lang, "question": q}
            for lang, q in zip(("fr", "en"), cases["chat"][0][1:3])
        ]
        start = now()
        await request("chat", **first[0])
        results["first_s"] = round(now() - start, 3)
        metrics.clear()
        for name, fr, en, expected, *previous in cases["chat"]:
            for index, (lang, q) in enumerate(zip(("fr", "en"), (fr, en)), 1):
                history = [
                    next(row[index] for row in cases["chat"] if row[0] == p) for p in previous
                ]
                start = now()
                out = await request("chat", question=q, language=lang, history=history)
                took = now() - start
                items = out["items"]
                found = {i["concept_id"] for i in items}
                label = name + "-" + lang
                if found:
                    latency.append(took)
                if found != set(expected):
                    seen.append([label, sorted(found)])
                if not expected and not items:
                    abstentions += 1
                correct += len(found & set(expected))
                valid += sum(
                    i["quote"] == api.app.state.approved[i["id"]]["content"] for i in items
                )
                fallback += out["mode"] == "fallback"
                if out["mode"] != "rules":
                    attempted += 1
                    m = metrics[-1]
                    raw.append(
                        [label, m.get("raw_id") in expected, bool(m.get("exact")), out["mode"]]
                    )
        results.update(
            warm_s=measure(latency),
            ttft_s=measure([m["ttft"] for m in metrics if "ttft" in m]),
            tok_s=measure([m["tps"] for m in metrics if m.get("tps")]),
            failures=seen,
            abstentions=abstentions,
            relevant=correct,
            citations=valid,
            attempts=attempted,
            fallback=fallback,
            raw=raw,
        )
        start = now()
        pair = await asyncio.gather(*(request("chat", **q) for q in first))
        results.update(pair_s=round(now() - start, 3), pair_modes=[r["mode"] for r in pair])
        offers = []
        for name, fr, en, expected in cases["offers"]:
            for lang, text in zip(("fr", "en"), (fr, en)):
                start = now()
                r = await request("match", text=text, language=lang, consent=True)
                found = {i["requirement"]["skillId"] for i in r["analysis"]["matches"]}
                proposed = {h["skillId"] for h in r["hints"]}
                offers.append(
                    [name + "-" + lang, sorted(found), sorted(proposed), round(now() - start, 3)]
                )
        results["offers"] = offers
        return results
    finally:
        api.chat = original


def memory():
    return round(int((group / "memory.current").read_text()) / 1048576)


def vram():
    return int(
        subprocess.check_output(
            ["nvidia-smi", "--query-gpu=memory.used", "--format=csv,noheader,nounits"]
        ).strip()
    )


async def main():
    size, device, threads = sys.argv[1:]
    api.enabled = size != "rules"
    path = model.weights(size) if api.enabled else None
    idle = vram()
    p, load = model.launch(path, device, threads) if path else (None, 0)
    samples = []

    async def sample():
        while True:
            samples.append((memory(), await asyncio.to_thread(vram)))
            await asyncio.sleep(0.25)

    monitor = asyncio.create_task(sample())
    try:
        async with (
            api.lifespan(api.app),
            httpx.AsyncClient(
                transport=httpx.ASGITransport(app=api.app), base_url="http://127.0.0.1:8765"
            ) as client,
        ):
            result = await run(client, size, device, threads)
        result.update(
            load_s=round(load, 3),
            vram_mib=max(y for x, y in samples) - idle,
            memory_mib=max(x for x, y in samples),
            memory_max=(group / "memory.max").read_text().strip(),
            cpu_max=(group / "cpu.max").read_text().strip(),
        )
        dest = ROOT / "results" / f"{size}-{device}-{threads}.json"
        dest.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
        print(dest.name, result["warm_s"], result["fallback"], result["failures"], flush=True)
    finally:
        monitor.cancel()
        if p:
            p.terminate()
            p.wait(timeout=15)


asyncio.run(main())
