"""Exercise the actual private overlay in an isolated loopback namespace."""
import json
import os
import secrets
import subprocess
import time
from pathlib import Path

docker = os.environ.get("DOCKER_CLI", "docker")
image = "caddy:2-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0"
client = os.environ.get("P4_TEST_CLIENT", "portfolio45-api:latest")


def run(*args, data=b""):
    return subprocess.check_output([docker, *args], input=data, timeout=40)


server = run("run", "-d", "--rm", "--network", "none", "--log-driver", "none",
             "-e", "P4_ORIGIN=http://127.0.0.1:8785", "--entrypoint", "sleep",
             image, "180").decode().strip()
try:
    def execute(*args, data=b""):
        return run("exec", "-i", server, *args, data=data)

    password = secrets.token_hex(24)
    hashed = execute("caddy", "hash-password", data=(password+"\n").encode()).strip()
    config = Path("platform/vps/Caddyfile").read_bytes()
    extra = Path("platform/vps/https.caddy").read_text().replace(
        "https://www.mickaelvo.fr {", "https://www.mickaelvo.fr {\n    tls internal").replace(
        "\nhttps://mickaelvo.fr {", "\nhttps://mickaelvo.fr {\n    tls internal")
    execute("sh", "-ec", "mkdir -p /run/secrets /srv; cat >/run/secrets/access; echo OK >/srv/index.html",
            data=b"pilot "+hashed+b"\n")
    execute("sh", "-ec", "cat >/tmp/Caddyfile; caddy validate --config /tmp/Caddyfile", data=config)
    execute("sh", "-ec", "mkdir -p /etc/caddy/sites; cat >/etc/caddy/sites/https.caddy; "
            "echo '127.0.0.1 api' >> /etc/hosts; caddy validate --config /tmp/Caddyfile", data=extra.encode())
    run("exec", "-d", server, "caddy", "run", "--config", "/tmp/Caddyfile")
    code = """
import base64,http.client,json,socket,ssl,sys,threading,http.server
passwd,ca=json.load(sys.stdin)
ctx=ssl.create_default_context(cadata=ca)
root='mickaelvo.fr'
class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        h=self.headers
        assert h['Host']=='127.0.0.1:8785' and h['Origin']=='http://127.0.0.1:8785'
        assert 'Cookie' not in h and 'Authorization' not in h
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b'API')
    def log_message(self,*args): pass
backend=http.server.HTTPServer(('127.0.0.1',8000),Handler)
threading.Thread(target=backend.serve_forever,daemon=True).start()
def check(path,host=root,port=443,auth=False,origin=None):
    c=http.client.HTTPConnection(host,port,timeout=5)
    raw=socket.create_connection(('127.0.0.1',port),5)
    c.sock=ctx.wrap_socket(raw,server_hostname=host) if port==443 else raw
    headers={'Cookie':'test=sample'}
    if auth:headers['Authorization']='Basic '+base64.b64encode(('pilot:'+passwd).encode()).decode()
    if origin:headers['Origin']=origin
    c.request('GET',path,headers=headers)
    r=c.getresponse()
    assert 'noindex' in (r.getheader('X-Robots-Tag') or ''), (host,path,r.status)
    result=r.status,r.getheader('Location'),r.getheader('Cache-Control'),r.read()
    c.close()
    return result
for host,port in [(root,80),('www.'+root,80),('www.'+root,443)]:
    status,loc,_,_=check('/test?a=1',host,port)
    assert status in (301,308) and loc=='https://mickaelvo.fr/test?a=1',(status,loc)
for host,port in [(root,443),('127.0.0.1',8785)]:
    assert all(check(p,host,port)[0]==401 for p in ['/','/api/health','/api/chat','/assets/probe.js'])
    status,_,cache,body=check('/',host,port,True)
    assert status==200 and cache=='no-store' and body.strip()==b'OK'
assert check('/api/health',auth=True,origin='https://mickaelvo.fr')[3]==b'API'
for foreign in ['https://other.invalid','http://127.0.0.1:8785','null']:
    assert check('/api/health',auth=True,origin=foreign)[0]==403
print('Internal CA verified, three redirects, anonymous 401, authenticated 200, noindex, API origin, tunnel OK')
"""
    for _ in range(25):
        if execute("sh", "-c", "test ! -s /data/caddy/pki/authorities/local/root.crt || echo ready"):
            break
        time.sleep(.2)
    ca = execute("cat", "/data/caddy/pki/authorities/local/root.crt").decode()
    print(run("run","--rm","-i","--network","container:"+server, "--log-driver","none",
              "--entrypoint","python",client,"-c",code,data=json.dumps([password,ca]).encode()).decode().strip())
    # Restart Caddy in this disposable namespace, then remove the TLS overlay.
    def restart():
        execute("sh", "-ec", "kill -TERM $(pidof caddy); "
                "for i in $(seq 1 50); do pidof caddy >/dev/null || exit 0; sleep 0.2; done; exit 1")
        run("exec", "-d", server, "caddy", "run", "--config", "/tmp/Caddyfile")
        time.sleep(1)

    restart()
    print(run("run","--rm","-i","--network","container:"+server, "--log-driver","none",
              "--entrypoint","python",client,"-c",code,data=json.dumps([password,ca]).encode()).decode().strip())
    execute("mv", "/etc/caddy/sites/https.caddy", "/tmp/disabled")
    restart()
    loopback = """
import http.client,socket
for port in [80,443]:
    with socket.socket() as test:
        assert test.connect_ex(('127.0.0.1',port))!=0
c=http.client.HTTPConnection('127.0.0.1',8785,timeout=5)
c.request('GET','/')
assert c.getresponse().status==401
print('Rollback OK. Only the authenticated pilot remains.')
"""
    print(run("run","--rm","--network","container:"+server,"--log-driver","none",
              "--entrypoint","python",client,"-c",loopback).decode().strip())
finally:
    run("stop","-t","1",server)
