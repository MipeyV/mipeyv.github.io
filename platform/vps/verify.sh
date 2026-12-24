#!/bin/bash
set -euo pipefail
base=${1:?}
auth=${2:?}
mode=${3:?}
for path in / /api/health; do
  test "$(curl -qsS --max-time 10 -o /dev/null -w '%{http_code}' "$base$path")" = 401
done
get() { curl -qfsS --config "$auth" --max-time 40 "$@"; }
get "$base/" | grep -q '<div id="root"'
get "$base/api/health" | python3 -c 'import json,sys
d=json.load(sys.stdin)
assert d["database"] and d["ocr"] and d["catalog"]==[170,85,18,0]
assert sys.argv[1]=="either" or d["model"]==(sys.argv[1] in ("deploy","enhanced"))
print("Database and OCR OK. Inference available:",d["model"])' "$mode"
for lang in FR EN; do
  get "$base/cv/Mickael_Vo_CV_Public_$lang.pdf" | cmp - "public/cv/Mickael_Vo_CV_Public_$lang.pdf"
  q="Qui est son employeur en alternance ?"
  if [ "$lang" = EN ]; then q="Who is his apprenticeship employer?"; fi
  get "$base/api/chat" -H "Origin: $base" --json "{\"language\":\"${lang,,}\",\"question\":\"$q\",\"consent\":true}" |
    python3 -c 'import json,sys; d=json.load(sys.stdin); assert d["mode"]=="rules" and d["items"][0]["concept_id"]=="experience:applied-ml"'
done
get "$base/api/match" -H "Origin: $base" --json '{"text":"SQL\nConcevoir des algorithmes pour interpréter des images","consent":true}' |
  python3 -c 'import json,sys; d=json.load(sys.stdin); assert "analysis" in d and (sys.argv[1] in ("either","enhanced") or d["fallback"]==(sys.argv[1] in ("rules","standard")))' "$mode"
echo 'Pilot checks OK'
