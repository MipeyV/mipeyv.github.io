"""Verify the dedicated read-only model directory without importing the API."""
import hashlib
import json
import sys
from pathlib import Path

folder = Path(sys.argv[1])
pin = json.loads(Path("experiments/p34r1/config.json").read_text())["largerModel"]
if set(folder.iterdir()) != {folder / item["file"] for item in pin["files"]}:
    sys.exit("Expected only the two pinned fragments")
for item in pin["files"]:
    path = folder / item["file"]
    if path.is_symlink() or not path.is_file() or path.stat().st_size != item["bytes"]:
        sys.exit("Invalid file")
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != item["sha256"]:
            sys.exit("Invalid SHA-256")
print("Qwen 7B SHA-256 OK")
