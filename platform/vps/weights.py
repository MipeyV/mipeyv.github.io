"""Download only explicitly requested, revision-pinned Qwen assets. No Hugging Face login."""
import argparse
import hashlib
import json
import os
import subprocess
import tempfile
from pathlib import Path

pins = json.loads(Path("experiments/p34r1/config.json").read_text())
models = {
    "7b": pins["largerModel"],
    "1.5b": pins["referenceModel"],
    # Official Qwen3, different from the community Instruct-2507 used in P4.4.2.
    "4b": {
        "repository": "Qwen/Qwen3-4B-GGUF",
        "revision": "bc640142c66e1fdd12af0bd68f40445458f3869b",
        "files": [{
            "file": "Qwen3-4B-Q4_K_M.gguf",
            "bytes": 2497280256,
            "sha256": "7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5",
        }],
    },
}


def verify(path, item):
    if path.is_symlink() or not path.is_file() or path.stat().st_size != item["bytes"]:
        raise ValueError(f"Invalid file: {path.name}")
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != item["sha256"]:
            raise ValueError(f"Invalid SHA-256: {path.name}")


def fetch(path, pin, item):
    url = f"https://huggingface.co/{pin['repository']}/resolve/{pin['revision']}/{path.name}"
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        staged = Path(tmp.name)
    try:
        subprocess.run(["curl", "-q", "--proto", "=https", "-fsSL", "--retry", "3",
                        "--max-time", "1800", "--output", staged, url], check=True)
        verify(staged, item)
        if os.getuid() == 0:
            os.chown(staged, 0, 10001)
        staged.chmod(0o640)
        os.link(staged, path)
    finally:
        staged.unlink(missing_ok=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path)
    parser.add_argument("--size", choices=models, default="7b")
    parser.add_argument("--fetch", action="store_true")
    args = parser.parse_args()
    folder, model = args.folder, models[args.size]
    if folder.is_symlink():
        parser.error("Use a dedicated directory")
    if args.fetch:
        folder.mkdir(parents=True, exist_ok=True)
        if os.getuid() == 0:
            os.chown(folder, 0, 10001)
            folder.chmod(0o750)
    for entry in model["files"]:
        target = folder / entry["file"]
        if args.fetch and not target.exists() and not target.is_symlink():
            fetch(target, model, entry)
        verify(target, entry)
    if set(folder.iterdir()) != {folder / item["file"] for item in model["files"]}:
        parser.error("Directory contains unexpected files")
    print(model["files"][0]["file"])
