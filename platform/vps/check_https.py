"""Private Caddy rehearsal with a disposable internal CA, no published ports or DNS."""
import os
from pathlib import Path
import secrets
import subprocess

docker = os.environ.get("DOCKER_CLI", "docker")
image = "caddy:2-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0"
client = os.environ.get("P4_TEST_CLIENT", "portfolio45-api:latest")


def run(*args, data=b""):
    return subprocess.check_output([docker, *args], input=data, timeout=40)


# The client and server share an isolated loopback namespace only.
server = run("run", "-d", "--rm", "--network", "none", "--log-driver", "none",
             "-e", "P4_ORIGIN=https://cv.example.invalid", "--entrypoint", "sleep",
             image, "180").decode().strip()
try:
    def execute(*args, data=b""):
        return run("exec", "-i", server, *args, data=data)

    password = secrets.token_hex(24)
    hashed = execute("caddy", "hash-password", data=(password+"\n").encode()).strip()
    config = Path("platform/vps/Caddyfile").read_text().replace(
        "{$P4_ORIGIN} {", "{$P4_ORIGIN} {\n\ttls internal")
    execute("sh", "-ec", "mkdir -p /run/secrets /srv; cat >/run/secrets/access; echo OK >/srv/index.html",
            data=b"pilot "+hashed+b"\n")
    execute("sh", "-ec", "cat >/tmp/Caddyfile; caddy validate --config /tmp/Caddyfile",
            data=config.encode())
    run("exec", "-d", server, "caddy", "run", "--config", "/tmp/Caddyfile")
    code = """
import base64,http.client,json,socket,ssl,sys
passwd,ca=json.load(sys.stdin)
ctx=ssl.create_default_context(cadata=ca)
def check(path,tls=True,auth=False):
    c=http.client.HTTPConnection('cv.example.invalid',443 if tls else 80,timeout=5)
    raw=socket.create_connection(('127.0.0.1',c.port),5)
    c.sock=ctx.wrap_socket(raw,server_hostname=c.host) if tls else raw
    headers={}
    if auth:headers['Authorization']='Basic '+base64.b64encode(('pilot:'+passwd).encode()).decode()
    c.request('GET',path,headers=headers)
    r=c.getresponse()
    result=r.status,r.getheader('Location'),r.getheader('Cache-Control'),r.read()
    c.close()
    return result
assert check('/',False)[:2]==(308,'https://cv.example.invalid/')
assert all(check(p)[0]==401 for p in ['/','/api/health','/api/chat','/assets/probe.js'])
status,_,cache,body=check('/',auth=True)
assert status==200 and cache=='no-store' and body.strip()==b'OK'
print('Internal CA verified, HTTPS redirect 308, anonymous 401, authenticated 200, no-store')
"""
    import json
    import time
    for _ in range(25):
        if execute("sh", "-c", "test ! -s /data/caddy/pki/authorities/local/root.crt || echo ready"):
            break
        time.sleep(.2)
    ca = execute("cat", "/data/caddy/pki/authorities/local/root.crt").decode()
    print(run("run","--rm","-i","--network","container:"+server, "--log-driver","none",
              "--entrypoint","python",client,"-c",code,data=json.dumps([password,ca]).encode()).decode().strip())
finally:
    run("stop","-t","1",server)
