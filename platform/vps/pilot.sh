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
unset P4_GGUF
export P4_MODELS P4_ORIGIN P4_SECRETS
flags=(--env-file "$config" --profile llm -f platform/vps/compose.yaml)
test "$P4_ORIGIN" = http://127.0.0.1:8785
if [[ -f /srv/portfolio/private-https.enabled ]]; then
  flags+=(-f platform/vps/https.yaml)
  case "${1:-}" in
    enhanced|switch|qualify|deploy) echo "STANDARD only during private HTTPS review"; exit 2 ;;
  esac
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
  standard)
    dc stop inference
    dc up -d --no-build --wait --wait-timeout 120 db api web
    bash platform/vps/verify.sh "$P4_ORIGIN" "$dir/probe" standard
    ;;
  enhanced)
    test "$P4_ORIGIN" = http://127.0.0.1:8785
    bash platform/vps/pilot.sh switch 4b
    ;;
  fetch|switch)
    test "$P4_ORIGIN" = http://127.0.0.1:8785
    case "${2:-}" in 1.5b|4b|7b) size=$2 ;; *) exit 2 ;; esac
    P4_MODELS=/srv/portfolio/models/$size
    if [ "$1" = fetch ]; then
      python3 platform/vps/weights.py "$P4_MODELS" --size "$size" --fetch
      exit
    fi
    P4_GGUF=$(python3 platform/vps/weights.py "$P4_MODELS" --size "$size")
    export P4_GGUF
    dc stop inference
    start=$(date +%s%3N)
    dc up -d --force-recreate --wait --wait-timeout 180 inference
    echo "$size healthcheck ready after $(( $(date +%s%3N) - start )) ms"
    ;;
  qualify)
    test "$P4_ORIGIN" = http://127.0.0.1:8785
    dc exec -T -e PYTHONPATH=/app/platform api python -c "$(cat platform/vps/qualify.py)" < platform/review/reserved.json
    ;;
  backup)
    archive=/srv/portfolio/backups/kb-$(date -u +%Y%m%dT%H%M%SZ).dump
    bash platform/vps/postgres.sh backup "$archive"
    bash platform/vps/postgres.sh check "$archive"
    echo "$archive"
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
  status)
    dc ps
    dc stats --no-stream
    free -m
    df -h /srv/portfolio
    ;;
  stop) dc stop ;;
  *) echo 'init | standard | enhanced | deploy | rules | verify | status | backup | stop | fetch SIZE | switch SIZE | qualify'; exit 2 ;;
esac
