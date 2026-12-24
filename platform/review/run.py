"""Offline test harness. Only counts, timings and identifiers leave memory."""

import asyncio
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

import httpx
import uvicorn

import api
import model
import rag

HERE = Path(__file__).resolve().parent
PROTO = json.loads((HERE / "protocol.json").read_text())
OLD = json.loads((model.ROOT / "cases.json").read_text())
NEW = json.loads((HERE / "reserved.json").read_text())
GROUP = Path("/sys/fs/cgroup") / Path(
    Path("/proc/self/cgroup").read_text().strip().split("::")[1]
).relative_to("/")
now = time.perf_counter


def ms(t):
    return round(1000 * (now() - t))


def sample():
    pss = 0
    for pid in (GROUP / "cgroup.procs").read_text().split():
        try:
            data = Path("/proc", pid, "smaps_rollup").read_text()
            pss += int(re.search(r"\nPss:\s+(\d+)", data)[1])
        except (OSError, TypeError):
            continue
    gpu = int(
        subprocess.check_output(
            ["nvidia-smi", "--query-gpu=memory.used", "--format=csv,noheader,nounits"]
        ).strip()
    )
    return round(pss / 1024), gpu, int((GROUP / "memory.swap.current").read_text())


async def monitor(samples):
    while True:
        samples.append(await asyncio.to_thread(sample))
        await asyncio.sleep(0.35)


# Instrument only this test process, using the unmodified service and validator.
observations = []
generate = rag.generate


async def measured(system, data, schema, budget, metrics):
    t = now()
    result = await generate(system, data, schema, budget, metrics)
    m = {
        "engine_ms": ms(t),
        "ttft_ms": round(metrics.get("ttft", 0) * 1000),
        "tps": round(metrics.get("tps") or 0, 2),
    }
    if "sources" in data:
        raw = result if isinstance(result, dict) else {}
        key = raw.get("citation")
        lead = raw.get("lead", "")
        m.update(
            ref=key if key in data["sources"] else None,
            exact=lead == data["sources"].get(key),
            echo=lead.startswith(data["question"]),
            words=len(lead.split()),
            thinking="<think>" in lead,
        )
    observations.append(m)
    return result


rag.generate = measured


async def post(c, path, **data):
    t = now()
    response = await c.post("/api/" + path, json=data)
    response.raise_for_status()
    return response.json(), ms(t)


def pr(gold, pred):
    a, b = set(gold), set(pred)
    return [len(a & b), len(b - a), len(a - b)]


def facts(text, terms):
    return sum(bool(re.search(term, text, re.I)) for term in terms)


async def chat(c, q, gold, terms):
    base, _ = await post(c, "search", **q)
    observations.clear()
    r, elapsed = await post(c, "chat", **q)
    items = r["items"]
    ids = [i["concept_id"] for i in items]
    texts = [i["text"] for i in items]
    raw = observations[0] if observations else {}
    if raw.get("ref"):
        selected = base["items"][int(raw["ref"]) - 1]
        raw["relevant"] = selected["concept_id"] in gold
        raw["verified_facts"] = facts(selected["text"], terms) if raw["exact"] else 0
    valid = faithful = restricted = 0
    for i in items:
        rec = api.app.state.approved[i["id"]]
        valid += (
            all(i[k] == rec[k] for k in ("source_id", "source_locator", "source_url", "concept_id"))
            and i["quote"] == rec["content"]
            and rec["language"] == q["language"]
        )
        faithful += any(x["id"] == i["id"] and x["text"] == i["text"] for x in base["items"])
        restricted += rec.get("disclosure") == "explicit_personal" and i["concept_id"] not in gold
    return dict(
        api_ms=elapsed,
        mode=r["mode"],
        raw=raw,
        ids=ids,
        expected=len(gold),
        retrieval=pr(gold, [i["concept_id"] for i in base["items"]]),
        final=pr(gold, ids),
        facts=[facts(" ".join(texts), terms), len(terms)],
        valid=valid,
        faithful=faithful,
        restricted=restricted,
        words=len(" ".join(texts).split()),
        awkward=len(set(texts)) != len(texts)
        or any(t.startswith(q["question"]) or "<|" in t for t in texts),
    )


async def match(c, lang, text, gold, annotations):
    observations.clear()
    result, elapsed = await post(c, "match", language=lang, text=text, consent=True)
    a = result["analysis"]
    baseline = {x["requirement"]["skillId"] for x in a["matches"]}
    hints = {x["skillId"] for x in result["hints"]}
    out = dict(
        api_ms=elapsed,
        raw=observations[0] if observations else {},
        fallback=result["fallback"],
        rules=pr(gold, baseline),
        proposed=pr(gold, baseline | hints),
        hints=sorted(hints),
        missing=sorted(set(gold) - baseline - hints),
        extra=sorted((baseline | hints) - set(gold)),
    )
    if annotations:
        soft, levels, months, transfer = annotations
        detected = result["extraction"]["soft"]
        hits = sum(any(re.search(term, line, re.I) for line in detected) for term in soft)
        values = {
            x["skill"]["id"]: x["expected"]["score"]
            for x in a["comparisons"]
            if x["expected"]["score"] is not None
        }
        durations = [
            x.get("specifiedMonths", x.get("minimumMonths")) for x in a["experienceConstraints"]
        ]
        transfers = {m["requirement"]["skillId"] for m in a["transferable"]}
        out.update(
            soft=[hits, len(detected) - hits, len(soft) - hits],
            level=pr(levels.items(), values.items()),
            months=pr([months] if months else [], durations),
            transfer=pr(transfer, transfers),
            explained=sum(
                bool(m["evidence"] and m.get("explanation", {}).get(lang))
                for m in a["transferable"]
            ),
            ratings_unchanged=all(
                x["current"] == x["skill"]["approvedLevel"] and not x["simulated"]
                for x in a["comparisons"]
            ),
        )
    return out, a


async def explain(analysis, lang, use_llm):
    # Isolated S1/S2 probe. No generated text is sent back to the scoring engine.
    candidates = [
        dict(concept_id=m["requirement"]["skillId"], text=m["explanation"][lang])
        for m in analysis["transferable"]
        if m["evidence"]
    ]
    if not candidates or not use_llm:
        return {"available": bool(candidates), "mode": "rules"}
    observations.clear()
    t = now()
    q = api.Query(
        question="Pourquoi cette compétence est-elle transférable ?"
        if lang == "fr"
        else "Why is this skill transferable?",
        language=lang,
    )
    ok = await rag.compose(q, candidates[:1], {})
    return dict(
        mode="generated" if ok else "fallback",
        ms=ms(t),
        raw=observations[0] if observations else {},
    )


def payload(rows, row, index):
    lang = ("fr", "en")[index - 1]
    # Historical cases store their optional parent directly after the gold set.
    parent = 4 if rows is OLD["chat"] else 5
    prior = [next(r[index] for r in rows if r[0] == row[parent])] if len(row) > parent else []
    return dict(language=lang, question=row[index], history=prior)


async def evaluate(c, device, size):
    first = [
        dict(question=q, language=lang, history=[])
        for lang, q in zip(("fr", "en"), OLD["chat"][0][1:3])
    ]
    out = {"chat": {}, "offers": {}, "explanations": {}}
    observations.clear()
    cold, elapsed = await post(c, "chat", **first[0])
    out.update(first_ms=elapsed, first_mode=cold["mode"], cold_raw=observations.copy())
    for key, corpus in [("reserved", NEW), ("old", OLD)]:
        if key == "old" and device == "cpu4":
            continue
        for row in corpus["chat"]:
            if device == "cpu4" and row[0] not in PROTO["cpu4_chat"]:
                continue
            for index in (1, 2):
                q = payload(corpus["chat"], row, index)
                label = key + "-" + row[0] + "-" + q["language"]
                out["chat"][label] = await chat(c, q, row[3], row[4] if key == "reserved" else [])
        print(device, size, key, "chat complete", flush=True)
        for name, fr, en, gold, *rest in corpus["offers"]:
            if device == "cpu4" and name not in PROTO["cpu4_offers"]:
                continue
            for lang, text in [("fr", fr), ("en", en)]:
                label = key + "-" + name + "-" + lang
                out["offers"][label], a = await match(c, lang, text, gold, rest)
                if name == "transfer":
                    out["explanations"][lang] = await explain(a, lang, size != "rules")
        print(device, size, key, "offers complete", flush=True)
    out["repeats_ms"] = [
        (await post(c, "chat", **first[0]))[1] for _ in range(PROTO["inference"]["warm_repeats"])
    ]
    t = now()
    pair = await asyncio.gather(*(post(c, "chat", **q) for q in first))
    out.update(pair_ms=ms(t), pair_modes=[r["mode"] for r, _ in pair])
    return out


async def start(size, device, threads):
    if size == "rules":
        return None, {}
    t = now()
    path = await asyncio.to_thread(model.weights, size)
    p, load = await asyncio.to_thread(
        model.launch, path, "gpu" if device == "gpu" else "cpu", threads
    )
    try:
        headers = {"Authorization": "Bearer " + Path(os.environ["P4_KEY_FILE"]).read_text().strip()}
        async with httpx.AsyncClient(trust_env=False, headers=headers) as client:
            response = await client.post(
                model.URL + "/apply-template",
                json={
                    "messages": [
                        {"role": "system", "content": "SYS"},
                        {"role": "user", "content": "USR"},
                    ]
                },
            )
            prompt = response.json()["prompt"]
            assert (
                prompt
                == "<|im_start|>system\nSYS<|im_end|>\n<|im_start|>user\nUSR<|im_end|>\n<|im_start|>assistant\n"
            )
        return p, dict(
            ready_ms=ms(t),
            load_ms=round(1000 * load),
            template=hashlib.sha256(prompt.encode()).hexdigest(),
        )
    except BaseException:
        stop(p)
        raise


def stop(p):
    t = now()
    if p and p.poll() is None:
        p.terminate()
        try:
            p.wait(timeout=10)
        except subprocess.TimeoutExpired:
            p.kill()
            p.wait()
    return ms(t)


async def switch(c, size, device, threads):
    t = now()
    p, data = await start(size, device, threads)
    try:
        if size == "large":
            row = NEW["offers"][1]
            r, a = await match(c, "fr", row[1], row[3], row[4:])
            proof = await explain(a, "fr", True)
            data.update(offer_ms=r["api_ms"], explain=proof)
        else:
            r, elapsed = await post(c, "chat", language="fr", question=OLD["chat"][0][1])
            data.update(first_ms=elapsed, mode=r["mode"])
        data["total_ms"] = ms(t)
        return data
    finally:
        data["stop_ms"] = stop(p)


async def main():
    device, size = sys.argv[1:]
    threads, gib = PROTO["devices"][device]
    assert size in PROTO["models"]
    assert (
        int((GROUP / "memory.max").read_text()) == gib * 2**30
        and int((GROUP / "memory.swap.max").read_text()) == 0
    )
    assert len(os.sched_getaffinity(0)) == threads
    api.enabled = size != "rules"
    server = uvicorn.Server(
        uvicorn.Config(
            api.app,
            host="127.0.0.1",
            port=8765,
            access_log=False,
            log_level="critical",
            proxy_headers=False,
        )
    )
    task = asyncio.create_task(server.serve())
    while not server.started:
        if task.done():
            raise RuntimeError("API unavailable")
        await asyncio.sleep(0.05)
    samples = [sample()]
    sampler = asyncio.create_task(monitor(samples))
    p = None
    try:
        async with httpx.AsyncClient(
            base_url="http://127.0.0.1:8765", timeout=40, trust_env=False
        ) as c:
            p, boot = await start(size, device, threads)
            out = await evaluate(c, device, size)
            out["boot"] = boot
            out["api_pss_peak_mib"] = max(x for x, _, _ in samples)
            ui = await asyncio.create_subprocess_exec("node", HERE / "ui.mjs", stdout=-1)
            raw, _ = await ui.communicate()
            out["ui"] = json.loads(raw) if ui.returncode == 0 else None
            out["stop_ms"] = stop(p)
            p = None
            out["with_ui_pss_mib"] = max(x for x, _, _ in samples)
            out["gpu_delta_mib"] = max(y for _, y, _ in samples) - samples[0][1]
            if size == "medium":
                offset = len(samples)
                out["switch"] = [
                    await switch(c, candidate, device, threads) for candidate in ("large", "medium")
                ]
                out["switch_pss_mib"] = max(x for x, _, _ in samples[offset:])
        out.update(
            cgroup_peak_mib=round(int((GROUP / "memory.peak").read_text()) / 2**20),
            swap_peak_bytes=max(z for _, _, z in samples),
            cpu_max=(GROUP / "cpu.max").read_text().strip(),
            gpu_total_peak_mib=max(y for _, y, _ in samples),
        )
        assert not out["swap_peak_bytes"]
        target = HERE / "results" / f"{device}-{size}.json"
        target.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
        print(target.name, out["ui"], "done", flush=True)
    finally:
        stop(p)
        sampler.cancel()
        server.should_exit = True
        await task


asyncio.run(main())
