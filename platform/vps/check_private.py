"""Run from the owner's computer. A rate-limit check occupies one private minute."""
import argparse
import json
import re
import ssl
import subprocess
import time
from pathlib import Path

import httpx

parser = argparse.ArgumentParser()
parser.add_argument("credential_file", type=Path)
parser.add_argument("--loopback", action="store_true")
parser.add_argument("--rate", action="store_true")
args = parser.parse_args()
assert args.credential_file.stat().st_mode & 0o077 == 0
key = re.fullmatch(r'user = "pilot:([a-f0-9]{48})"', args.credential_file.read_text().strip())
assert key
site = "https://mickaelvo.fr"
base = "http://127.0.0.1:8785" if args.loopback else site
tls = ssl.create_default_context()
headers = {"Origin": base}
marker = "SYNTHETIC_45_PRIVATE"
records = json.loads(subprocess.check_output(
    ["node", "platform/.runtime/engine/engine.mjs"], input=b'{"action":"import"}'
))["records"]
private = [r for r in records if r.get("fiche")]
assert len(private) == 94
allowed = {r["id"]:r for r in records if not r.get("fiche")}


def check(r, expected=200):
    assert r.status_code == expected, (r.request.url.path, r.status_code, expected)
    assert marker.encode() not in r.content and not r.cookies
    if not args.loopback:
        assert "noindex" in r.headers.get("x-robots-tag", "")
    if expected == 200:
        assert "no-store" in r.headers.get("cache-control", "")
    if "json" in r.headers.get("content-type", ""):
        assert not any(t[k] in r.text for t in private for k in ("content", "concept_id", "id"))
    return r


with httpx.Client(timeout=12, trust_env=False, verify=tls) as anonymous:
    if not args.loopback:
        for host in ("http://mickaelvo.fr", "http://www.mickaelvo.fr", "https://www.mickaelvo.fr"):
            r = anonymous.get(host+"/cv/test?lang=fr")
            assert r.status_code in (301, 308) and r.headers["location"] == site+"/cv/test?lang=fr"
    for path in ("/", "/api/health", "/api/profile", "/api/search", "/api/chat", "/api/match",
                 "/api/ocr", "/assets/test.js", "/cv/Mickael_Vo_CV_Public_FR.pdf"):
        check(anonymous.get(base+path), 401)
    for path in ("/api/chat", "/api/ocr", "/api/match"):
        check(anonymous.post(base+path,json={}), 401)
    print("Anonymous routes denied, TLS and redirect checks applicable to target passed")

# Never follow a redirect with credentials. Only the two hard-coded origins are eligible.
with httpx.Client(base_url=base, auth=("pilot", key[1]), headers=headers, trust_env=False,
                  follow_redirects=False, verify=tls, timeout=18) as c:
    page = check(c.get("/"))
    assert '<div id="root"' in page.text
    for asset in re.findall(r'(?:src|href)="(/assets/[^"]+)"',page.text):
        check(httpx.get(base+asset, trust_env=False, verify=tls, timeout=12),401)
        check(c.get(asset))
    state = check(c.get("/api/health")).json()
    assert state == dict(database=True, catalog=[170,85,18,0], model=False, ocr=True)
    total = citations = 0
    for col,lang in [(1, "fr"), (2, "en")]:
        check(c.get("/api/profile", params={"language":lang}))
        path = "cv/Mickael_Vo_CV_Public_"+lang.upper()+".pdf"
        assert check(c.get("/"+path)).content == Path("public",path).read_bytes()
        previous = {}
        for row in json.loads(Path("platform/review/reserved.json").read_text())["chat"]:
            question = row[col]
            payload = dict(question=question, language=lang, consent=True,
                           history=[previous[k] for k in row[5:]])
            answer = check(c.post("/api/chat", json=payload)).json()
            previous[row[0]] = question
            expected = [k for k in row[3] if not k.startswith("human:")]
            assert sorted(expected) == sorted(i["concept_id"] for i in answer["items"])
            assert answer["mode"] == "rules" and not answer["suggestions"]
            if expected:
                assert all(re.search(p," ".join(i["text"] for i in answer["items"]),re.I) for p in row[4])
            for i in answer["items"]:
                r = allowed[i["id"]]
                assert r["language"] == lang and i["quote"] == r["content"] and i["source_id"] == r["source_id"]
                citations += 1
            total += 1
    assert (total,citations)==(24,14)
    print("STANDARD, both CVs, 24 scoped turns, 14 citations, 94 restricted passages checked")
    for route in ("chat","search"):
        check(c.post("/api/"+route,json={"question":marker}),403)
        check(c.post("/api/"+route,json={"question":marker,"consent":True,"scope":"private"}),422)
    check(c.post("/api/chat",headers={"Origin":"https://other.invalid"},json={"question":marker}),403)
    check(c.post("/api/match",json={"text":marker}),422)
    check(c.post("/api/match",json={"text":"a"*30001,"consent":True}),422)
    check(c.post("/api/match",json={"text":"a"*160001,"consent":True}),413)
    png={"Content-Type":"image/png"}
    check(c.post("/api/ocr",headers=png,content=marker),403)
    png["x-ocr-consent"]="yes"
    check(c.post("/api/ocr",headers=png,content=marker),422)
    check(c.post("/api/ocr",headers=png,content=b"0"*(5*1024*1024+1)),413)
    print("Consent, error handling, foreign origin and size limits OK")
    if args.rate:
        for i in range(61):
            response=c.post("/api/match",json={})
            if response.status_code==429:
                check(response,429)
                break
            check(response,422)
            time.sleep(.25)
        else:
            raise AssertionError("rate limit missing")
        check(c.get("/api/health"))
        print("429 confirmed, health remains available",flush=True)
        time.sleep(61)
        check(c.post("/api/match",json={}),422)
        print("POST budget recovered")
