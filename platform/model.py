"""Use the pinned P3.4.R1 artifacts, never fetch a model at runtime."""

import hashlib
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parent
PIN = json.loads((ROOT.parent / "experiments/p34r1/config.json").read_text())
CACHE = Path.home() / ".cache"
RUNTIME = CACHE / "portfolio-p34/runtime"
BIN = RUNTIME / "llama-b13642"
URL = "http://inference:8080" if os.getenv("P4_ORIGIN") else "http://127.0.0.1:11437"


def verify(folder, entries):
    for entry in entries:
        path = folder / entry["file"]
        with path.open("rb") as f:
            if (
                path.stat().st_size != entry["bytes"]
                or hashlib.file_digest(f, "sha256").hexdigest() != entry["sha256"]
            ):
                raise RuntimeError("Artifact mismatch: " + path.name)
    return folder / entries[0]["file"]


def weights(size):
    if size == "medium":
        medium = json.loads((ROOT / "review/medium.json").read_text())
        return verify(CACHE / "portfolio-p442/models", medium["files"])
    key, folder = {
        "small": ("referenceModel", "portfolio-p33"),
        "large": ("largerModel", "portfolio-p34"),
    }[size]
    return verify(CACHE / folder / "models", PIN[key]["files"])


def launch(path, device, threads):
    verify(RUNTIME, PIN["archives"])
    libs = f"{BIN}:{RUNTIME}/cudart-llama-b13642-bin-ubuntu-cuda-12.8-x64"
    cmd = [
        BIN / "llama-server",
        "-m",
        path,
        "--host",
        "127.0.0.1",
        "--port",
        "11437",
        "-ngl",
        "99" if device == "gpu" else "0",
        "-t",
        str(threads),
        "-tb",
        str(threads),
        "-c",
        "4096" if os.getenv("P4_CPU_PILOT") else "8192",
        "-np",
        "1" if os.getenv("P4_CPU_PILOT") else "2",
        "--offline",
        "--no-webui",
        "--no-slots",
        "--no-cache-prompt",
        "--cache-ram",
        "0",
        "--no-cache-idle-slots",
        "--log-disable",
    ]
    if key := os.getenv("P4_KEY_FILE"):
        cmd.extend(["--api-key-file", key])
    if device == "cpu":
        cmd.extend(["--device", "none"])
    with httpx.Client(trust_env=False, timeout=1) as client:
        try:
            client.get(URL + "/health")
            raise RuntimeError("Local model port already occupied")
        except httpx.ConnectError:
            pass
        start = time.monotonic()
        p = subprocess.Popen(
            cmd,
            env=dict(os.environ, LD_LIBRARY_PATH=libs, OMP_THREAD_LIMIT=str(threads)),
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            start_new_session=True,
        )
        try:
            for _ in range(600):
                if p.poll() is not None:
                    raise RuntimeError("llama.cpp failed")
                try:
                    if client.get(URL + "/health").is_success:
                        return p, time.monotonic() - start
                except httpx.HTTPError:
                    pass
                time.sleep(0.1)
            raise TimeoutError
        except BaseException:
            if p.poll() is None:
                p.kill()
                p.wait()
            raise


if __name__ == "__main__":
    if sys.argv[1] == "verify":
        verify(RUNTIME, PIN["archives"])
        print(weights("small").name, weights("large").name, "SHA-256 OK")
    else:
        p, elapsed = launch(weights(sys.argv[1]), sys.argv[2], int(sys.argv[3]))
        (ROOT / ".runtime/model.pid").write_text(str(p.pid))
        print(f"llama.cpp ready in {elapsed:.2f}s")
