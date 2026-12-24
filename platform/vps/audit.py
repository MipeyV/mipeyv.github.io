"""Fail without printing passages. Run after building both sites."""
import json
import subprocess
from pathlib import Path

catalog = json.loads(subprocess.check_output(
    ["node", "platform/.runtime/engine/engine.mjs"], input=b'{"action":"import"}'
))
records = [r for r in catalog["records"] if r.get("fiche")]
assert records
for root in (Path("dist"), Path("platform/.runtime/web")):
    files = [p for p in root.rglob("*") if p.is_file()]
    assert files and all(p.suffix in {".js", ".css", ".html", ".pdf", ".mjs"} for p in files)
    for p in files:
        body = p.read_bytes()
        for r in records:
            for field in ("concept_id", "content", "summary"):
                for marker in (r[field], json.dumps(r[field], ensure_ascii=False)[1:-1],
                               json.dumps(r[field], ensure_ascii=True)[1:-1]):
                    if marker.encode() in body:
                        raise ValueError(f"Restricted marker in {p}")
    print(root, len(files), "files checked against", len(records), "testimony records")
