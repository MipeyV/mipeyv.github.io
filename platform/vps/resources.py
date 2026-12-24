"""Sample only the four pilot cgroups while a qualification is in progress."""
import json
import sys
import time
from pathlib import Path


def counters(path):
    return int(dict(line.split() for line in (path / "cpu.stat").read_text().splitlines())["usage_usec"])


def group(pid):
    relative = Path("/proc", pid, "cgroup").read_text().strip().split("::")[1]
    return Path("/sys/fs/cgroup") / relative.lstrip("/")


groups = {name: group(pid) for name, pid in zip(("web", "api", "db", "inference"), sys.argv[2:], strict=True)}
start = last = time.monotonic()
before = {n: counters(g) for n, g in groups.items()}
prev = before.copy()
peak = {n: 0 for n in groups}
cores = peak.copy()
system = 0

while Path(sys.argv[1]).exists():
    now = time.monotonic()
    memory = {line.split(":")[0]: int(line.split()[1]) for line in Path("/proc/meminfo").read_text().splitlines()
              if line.startswith(("MemTotal:", "MemAvailable:"))}
    system = max(system, (memory["MemTotal"] - memory["MemAvailable"]) // 1024)
    for name, path in groups.items():
        peak[name] = max(peak[name], int((path / "memory.current").read_text()) // 2**20)
        used = counters(path)
        if now-last >= 1:
            cores[name] = max(cores[name], (used-prev[name]) / (now-last) / 1e6)
        prev[name] = used
    last = now
    time.sleep(2)

print(json.dumps(dict(system_used_peak_mib=system, services={
    n: dict(peak_mib=peak[n], peak_cores=round(cores[n], 2),
            mean_cores=round((prev[n]-before[n])/max(1, last-start)/1e6, 2),
            oom_kills=int(dict(line.split() for line in (g / "memory.events").read_text().splitlines())["oom_kill"]))
    for n, g in groups.items()
})))
