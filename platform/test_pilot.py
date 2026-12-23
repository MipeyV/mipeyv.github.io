import asyncio
import time

import api
import httpx
import pytest


def test_private_pilot(monkeypatch):
    site = "https://pilot.example.invalid"
    monkeypatch.setattr(api, "origin", site)
    monkeypatch.setattr(api, "matching_enabled", True)
    monkeypatch.setattr(api, "requests", [])

    async def check():
        async with (
            api.lifespan(api.app),
            httpx.AsyncClient(transport=httpx.ASGITransport(app=api.app), base_url=site) as c,
        ):
            assert (await c.get("/api/profile", headers={"Host": "localhost:8765"})).status_code == 403
            data = {"question": "Qui est son employeur en alternance ?"}
            wrong = await c.post("/api/chat", json=data, headers={"Origin": "https://other.invalid"})
            assert wrong.status_code == 403
            response = await c.post("/api/chat", json=data, headers={"Origin": site})
            assert response.json()["mode"] == "rules"
            async with api.inference:
                r = await c.post("/api/match", json={"text": "SQL", "consent": True})
                assert r.json()["fallback"] and not r.json()["hints"]
            api.requests[:] = [time.monotonic()] * 60
            assert (await c.post("/api/chat", json=data)).status_code == 429
            assert (await c.get("/api/profile")).status_code == 200
            api.requests[:] = [time.monotonic() - 61] * 60
            assert (await c.post("/api/chat", json=data)).status_code == 200

    asyncio.run(check())


def test_disconnect_releases_inference():
    async def check():
        started = asyncio.Event()

        async def receive(self):
            await started.wait()
            return {"type": "http.disconnect"}

        async def busy():
            async with api.inference:
                started.set()
                await asyncio.sleep(10)

        request = type("Client", (), {"receive": receive})()
        with pytest.raises(api.HTTPException) as exc:
            await asyncio.wait_for(api.connected(request, busy()), 1)
        assert exc.value.status_code == 499
        assert not api.inference.locked()

    asyncio.run(check())
