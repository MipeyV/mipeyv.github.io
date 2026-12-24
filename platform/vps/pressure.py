"""Exercise backpressure under a soft memory threshold without filling host RAM."""
import asyncio
import collections
import time
from pathlib import Path

import api
import httpx

group = Path("/sys/fs/cgroup") / Path("/proc/self/cgroup").read_text().strip().split("::")[1].lstrip("/")


async def test():
    assert not api.matching_enabled
    assert (group / "memory.max").read_text().strip() == str(1280*2**20)
    async with api.lifespan(api.app), httpx.AsyncClient(
        transport=httpx.ASGITransport(app=api.app), base_url="http://127.0.0.1:8765"
    ) as client:
        before = time.monotonic()
        responses = await asyncio.gather(*[
            client.post("/api/match", json={"text": "SQL\n" + "Data " * 5999 + ".", "consent": True})
            for _ in range(12)
        ])
        counts = collections.Counter(r.status_code for r in responses)
        print("12 x 30k", counts, round(time.monotonic() - before, 2), "s")
        profile = await client.get("/api/profile")
        print("recovery", profile.status_code)
        assert profile.is_success
        assert counts[429] and set(counts) <= {200, 429, 504}
        if int((group / "memory.high").read_text()) >= 256*2**20:
            assert counts[200] and not counts[504]
        assert all(r.json()["fallback"] for r in responses if r.status_code == 200)
        for key in ["memory.peak", "memory.events", "memory.swap.peak", "cpu.stat"]:
            print(key, (group / key).read_text().strip())


asyncio.run(test())
