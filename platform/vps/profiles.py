"""Private CPU pilot only. Exercise synthetic offers without persisting payloads."""
import concurrent.futures
import json
import os
import statistics
import subprocess
import time
from pathlib import Path

root = Path("/srv/portfolio")
url = "http://127.0.0.1:8785"
compose = ["docker", "compose", "--env-file", str(root / "pilot.env"), "--profile", "llm",
           "-f", "platform/vps/compose.yaml"]
clock = time.monotonic


def command(*args, data=None):
    return subprocess.check_output(args, input=data, timeout=200).decode().strip()


def pilot(*args):
    return command("bash", "platform/vps/pilot.sh", *args)


def memory():
    lines = Path("/proc/meminfo").read_text().splitlines()
    m = {l.split(":")[0]: int(l.split()[1]) for l in lines}
    pressure = Path("/proc/pressure/memory").read_text().split("full avg10=")[1].split()[0]
    if m["MemAvailable"] < 1024**2 or float(pressure) > 1:
        raise RuntimeError("memory guard")
    return (m["MemTotal"] - m["MemAvailable"]) // 1024


def call(path, **body):
    memory()
    extra = ["--json", "@-"] if body else []
    t = clock()
    r = json.loads(command("curl", "-qfsS", "--max-time", "38", "--config",
                           str(root / "secrets/probe"), "-H", "Origin: " + url,
                           url + "/api/" + path, *extra,
                           data=json.dumps(body).encode() if body else None))
    return r, round((clock()-t)*1000)


def group(name):
    container = command(*compose, "ps", "-q", name)
    pid = command("docker", "inspect", "--format", "{{.State.Pid}}", container)
    relative = Path("/proc", pid, "cgroup").read_text().split("::")[1].strip()
    return Path("/sys/fs/cgroup") / relative.lstrip("/")


def counter(path, file, key):
    return int(dict(line.split() for line in (path/file).read_text().splitlines())[key])


def run(enhanced):
    sizes = ["web", "api", "db"] + (["inference"] if enhanced else [])
    groups = [group(n) for n in sizes]
    def cpu():
        return sum(counter(g, "cpu.stat", "usage_usec") for g in groups)
    def chat(i):
        lang = ["fr", "en"][i%2]
        q = ["Qui est son employeur en alternance ?", "Who is his apprenticeship employer?"][i%2]
        r, ms = call("chat", language=lang, question=q, consent=True)
        assert r["mode"] == "rules" and r["items"][0]["concept_id"] == "experience:applied-ml"
        return ms
    state, _ = call("health")
    assert state["ocr"] and state["database"] and state["model"] == enhanced
    memory_samples = [memory()]
    t, before = clock(), cpu()
    latencies = []
    with concurrent.futures.ThreadPoolExecutor(3) as executor:
        for n in (1, 2, 3):
            latencies.extend(executor.map(chat, range(n)))
            memory_samples.append(memory())
    offers = json.loads(Path("platform/review/reserved.json").read_text())["offers"]
    matches = []
    for row in [offers[3], offers[0]]:
        result, ms = call("match", text=row[1], language="fr", consent=True)
        assert "analysis" in result and (enhanced or result["fallback"])
        matches.append([ms, result["fallback"]])
        memory_samples.append(memory())
    cores = round((cpu()-before)/1e6/(clock()-t), 2)
    assert not any(counter(g, "memory.events", "oom_kill") for g in groups)
    return dict(chat_ms=latencies, median_ms=statistics.median(latencies), match_ms_fallback=matches,
                mean_cores=cores, system_used_sample_max_mib=max(memory_samples),
                end_mib={name:int((g/"memory.current").read_text())//2**20
                         for name,g in zip(sizes,groups)})


def main():
    if os.geteuid() != 0:
        raise SystemExit("Operator required")
    pilot("standard")
    print("STANDARD", json.dumps(run(False)), flush=True)
    # No ports, application files, credentials, or data. Bounded CPU and RAM.
    stress = """
import multiprocessing as mp,time
def worker():
    data=bytearray(1408*1024*1024)
    t=time.monotonic()+22
    while time.monotonic()<t:
        sum(range(50000))
if __name__=="__main__":
    a=mp.Process(target=worker)
    a.start()
    worker()
    a.join()
"""
    memory()
    command("systemd-run", "--quiet", "--collect", "--unit=portfolio45-synthetic",
            "-p", "CPUQuota=200%", "-p", "MemoryMax=4G", "-p", "PrivateNetwork=yes",
            "-p", "DynamicUser=yes", "-p", "ProtectSystem=strict", "-p", "ProtectHome=yes",
            "-p", "RuntimeMaxSec=35", "/usr/bin/python3", "-c", stress)
    time.sleep(4)
    load = Path("/sys/fs/cgroup/system.slice/portfolio45-synthetic.service")
    used = int((load/"memory.current").read_text())//2**20
    assert used > 2750
    start, prev = clock(), counter(load,"cpu.stat","usage_usec")
    shared = run(False)
    shared["synthetic_mib"] = used
    shared["synthetic_cores"] = round((counter(load,"cpu.stat","usage_usec")-prev)/1e6/(clock()-start),2)
    print("SHARED", json.dumps(shared), flush=True)
    time.sleep(25)
    memory()
    t = clock()
    try:
        start = pilot("enhanced")
        print("LOAD", round(1000*(clock()-t)), start.split()[-2], flush=True)
        time.sleep(20)
        print("AI_ENHANCED", json.dumps(run(True)), flush=True)
        # Rehearse a short idle window on a private session with no other users.
        time.sleep(15)
    finally:
        t = clock()
        command(*compose, "stop", "inference")
        print("UNLOAD", round(1000*(clock()-t)), flush=True)
    pilot("standard")
    print("STANDARD_RESTORED", memory(), flush=True)


if __name__ == "__main__":
    main()
