#!/bin/bash
# Called by a timer, never a dependency of multi-user.target.
set -euo pipefail
export LC_ALL=C PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
umask 077
stamp() { printf '%s %s\n' "$(date -u +%FT%TZ)" "$1"; }
trap 'stamp "CHECK_FAILED line=$LINENO"' ERR
stamp START
sshd -t
settings=$(sshd -T)
for setting in 'permitrootlogin no' 'passwordauthentication no' 'authenticationmethods publickey' 'kbdinteractiveauthentication no' 'pubkeyauthentication yes'; do
  grep -qx "$setting" <<<"$settings"
done
for unit in docker ssh fail2ban ufw portfolio45-backup.timer;do systemctl is-active --quiet "$unit";done
fail2ban-client status sshd >/dev/null
firewall=$(ufw status verbose)
grep -q '^Default: deny (incoming)' <<<"$firewall"
grep -Eq '^22/tcp +LIMIT IN' <<<"$firewall"
grep -Eq '^22/tcp \(v6\) +LIMIT IN' <<<"$firewall"
stamp SECURITY_OK
dc() { docker compose --env-file /srv/portfolio/pilot.env --profile llm -f platform/vps/compose.yaml "$@"; }
for name in db api web;do
  id=$(dc ps -q "$name")
  test -n "$id"
  for _ in {1..20};do
    if [[ $(docker inspect --format '{{.State.Health.Status}}' "$id") = healthy ]];then break;fi
    sleep 3
  done
  test "$(docker inspect --format '{{.State.Health.Status}}' "$id")" = healthy
  test "$(docker inspect --format '{{.HostConfig.LogConfig.Type}}' "$id")" = none
  stamp "$name HEALTHY"
done
test -z "$(dc ps -q inference)"
test "$(dc port web 8785)" = 127.0.0.1:8785
bash platform/vps/verify.sh http://127.0.0.1:8785 /srv/portfolio/secrets/probe standard
stamp STANDARD_OK
if [[ -f /srv/portfolio/private-https.enabled ]]; then
  test "$(dc port web 80)" = 0.0.0.0:80
  test "$(dc port web 443)" = 0.0.0.0:443
  code=$(curl -qsS --noproxy '*' --resolve mickaelvo.fr:443:127.0.0.1 --max-time 10 -o /dev/null -w '%{http_code}' https://mickaelvo.fr/)
  test "$code" = 401
  stamp TLS_OK
fi
