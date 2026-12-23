#!/bin/bash
# Operator on Linux only. No DNS or host firewall changes.
set -euo pipefail
umask 077
cd "$(dirname "$0")/../.."
config=/srv/portfolio/pilot.env
test "$(id -u)" = 0 && test "$(stat -c '%u:%a' "$config")" = 0:600 || exit 1
# Root-owned file copied from .env.example
. "$config"
dir=${P4_SECRETS:?}
test "$dir" = /srv/portfolio/secrets
flags=(--env-file "$config" --profile llm -f platform/vps/compose.yaml)
if [[ "$P4_ORIGIN" != http://127.0.0.1:8785 ]]; then
  [[ "$P4_ORIGIN" =~ ^https://[a-z0-9.-]+$ && "${2:-}" = https ]] || exit 2
  flags+=(-f platform/vps/https.yaml)
fi
dc() { docker compose "${flags[@]}" "$@"; }
dc config --quiet
case "${1:-}" in
  init)
    mkdir -m 700 "$dir"
    for file in admin role inference_key; do openssl rand -hex 32 > "$dir/$file"; done
    printf 'db:5432:portfolio:portfolio:%s\n' "$(cat "$dir/role")" > "$dir/pgpass"
    secret=$(openssl rand -hex 24)
    printf 'user = "pilot:%s"\n' "$secret" > "$dir/probe"
    hash=$(printf '%s\n' "$secret" | docker run --rm --network none -i caddy:2-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0 caddy hash-password)
    [[ "$hash" == '$2'* ]]
    printf 'pilot %s\n' "$hash" > "$dir/access"
    chown 999:999 "$dir"/{admin,role}
    chown 10001:10001 "$dir"/{pgpass,inference_key,access}
    chmod 400 "$dir"/*
    ;;
  deploy|rules)
    if [ "$1" = deploy ]; then
      python3 platform/vps/weights.py "$P4_MODELS"
    else
      dc stop inference
    fi
    dc build web api
    dc up -d --wait --wait-timeout 120 db api web
    if [ "$1" = deploy ]; then
      dc up -d --wait --wait-timeout 180 inference
    fi
    bash platform/vps/verify.sh "$P4_ORIGIN" "$dir/probe" "$1"
    ;;
  verify) bash platform/vps/verify.sh "$P4_ORIGIN" "$dir/probe" either ;;
  status) dc ps ;;
  stop) dc stop ;;
  *) echo 'init | deploy | rules | verify | status | stop [https]'; exit 2 ;;
esac
