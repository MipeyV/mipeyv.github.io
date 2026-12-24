#!/bin/bash
# Custom archive plus restoration to a fresh DB. No existing database is replaced.
set -euo pipefail
umask 077
pg() {
  if [ "${P4_NATIVE_CHECK:-}" = yes ]; then
    "$@"
  else
    docker compose --env-file /srv/portfolio/pilot.env -f platform/vps/compose.yaml exec -T -u postgres db "$@"
  fi
}
db=${PGDATABASE:-portfolio}
if [ "${P4_NATIVE_CHECK:-}" != yes ]; then db=portfolio; fi
case "$1" in
  backup)
    set -C
    pg pg_dump -Fc -d "$db" > "${2:?new archive path}"
    ;;
  check)
    test -s "$2"
    scratch="p45_restore_$(openssl rand -hex 8)"
    pg createdb -T template0 "$scratch"
    trap 'pg dropdb "$scratch"' EXIT
    pg pg_restore --no-owner --no-acl --exit-on-error --single-transaction -d "$scratch" < "$2"
    query='SELECT id,entry FROM p4_kb ORDER BY id COLLATE "C"'
    signature() { pg psql -XAt -v ON_ERROR_STOP=1 -d "$1" -c "$query" | sha256sum; }
    current=$(signature "$db")
    restored=$(signature "$scratch")
    test "$current" = "$restored"
    test "$(pg psql -XAt -d "$scratch" -c 'SELECT count(*) FROM p4_kb')" = 267
    echo 'Restore verified, 267 entries identical'
    ;;
  *) exit 2 ;;
esac
