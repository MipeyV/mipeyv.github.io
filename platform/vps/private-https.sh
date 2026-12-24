#!/bin/bash
# Keep the original API, database, credentials and persistent certificate volume.
set -euo pipefail
umask 077
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin LC_ALL=C
cd "$(dirname "$0")/../.."
config=/srv/portfolio/pilot.env
flag=/srv/portfolio/private-https.enabled
base=http://127.0.0.1:8785
auth=/srv/portfolio/secrets/probe
[[ $EUID = 0 && $(stat -c '%u:%a' "$config") = 0:600 ]]
grep -qxF "P4_ORIGIN=$base" "$config"
common=(--env-file "$config" --profile llm -f platform/vps/compose.yaml)
dc() { docker compose "${common[@]}" "$@"; }
tls() { dc -f platform/vps/https.yaml "$@"; }
exec 9>/run/lock/portfolio45-private-https.lock
flock -n 9
private_check() {
  test "$(dc port web 8785)" = 127.0.0.1:8785
  for s in api db; do
    test -z "$(docker port "$(dc ps -q "$s")")"
  done
  test -z "$(dc ps -q inference)"
  bash platform/vps/verify.sh "$base" "$auth" standard
}
rollback() {
  trap - ERR
  if [[ -f $flag ]]; then unlink "$flag"; fi
  dc up -d --no-deps --force-recreate --no-build --wait --wait-timeout 120 web
  private_check
  docker inspect --format '{{json .HostConfig.PortBindings}}' "$(dc ps -q web)" |
    python3 -c 'import json,sys; p=json.load(sys.stdin); assert p=={"8785/tcp":[{"HostIp":"127.0.0.1","HostPort":"8785"}]}'
  echo LOOPBACK_VERIFIED
}
case "${1:-}" in
  rollback) rollback; exit ;;
  enable) ;;
  *) echo "Use enable or rollback"; exit 2 ;;
esac
test ! -e "$flag"
private_check
tls config --format json | python3 -c 'import json,sys
s=json.load(sys.stdin)["services"]
assert not any(v.get("ports") for k,v in s.items() if k!="web")
ports={(p["host_ip"],int(p["published"]),p["target"],p["protocol"]) for p in s["web"]["ports"]}
assert ports=={("127.0.0.1",8785,8785,"tcp"),("0.0.0.0",80,80,"tcp"),("0.0.0.0",443,443,"tcp")}
assert any(v["target"]=="/data" and v["type"]=="volume" for v in s["web"]["volumes"])'
for name in mickaelvo.fr www.mickaelvo.fr; do
  test "$(getent ahostsv4 "$name" | awk '{print $1}' | sort -u)" = "${P4_EXPECTED_IPV4:?}"
done
if ss -H -ltn '( sport = :80 or sport = :443 )' | grep -q .; then echo "Port occupied"; exit 1;fi
for name in api db; do
  test "$(docker inspect --format '{{.State.Health.Status}}' "$(dc ps -q "$name")")" = healthy
done
bash platform/vps/pilot.sh backup >/dev/null
echo BACKUP_VERIFIED
# No automatic retries of failed certificate orders. Keep the original loopback site on failure.
trap 'echo "HTTPS check failed, restoring loopback"; rollback; exit 1' ERR
touch "$flag"
tls up -d --no-deps --force-recreate --no-build --wait --wait-timeout 120 web
private_check
for _ in {1..48};do
  code=$(curl -qs --noproxy '*' --resolve mickaelvo.fr:443:127.0.0.1 --max-time 6 -o /dev/null -w '%{http_code}' https://mickaelvo.fr/ || true)
  www=$(curl -qs --noproxy '*' --resolve www.mickaelvo.fr:443:127.0.0.1 --max-time 6 -o /dev/null -w '%{redirect_url}' https://www.mickaelvo.fr/ || true)
  if [[ $code == 401 && $www == https://mickaelvo.fr/ ]];then break;fi
  sleep 5
done
[[ $code == 401 && $www == https://mickaelvo.fr/ ]]
curl -qfsS --noproxy '*' --resolve mickaelvo.fr:443:127.0.0.1 --max-time 10 --config "$auth" https://mickaelvo.fr/api/health |
  python3 -c 'import json,sys;r=json.load(sys.stdin);assert r["database"] and r["ocr"] and not r["model"] and r["catalog"]==[170,85,18,0]'
trap - ERR
echo HTTPS_PRIVATE_VERIFIED
