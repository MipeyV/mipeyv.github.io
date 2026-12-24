#!/bin/bash
# Run only on an idle pilot. Store aggregates, never requests or model responses.
set -euo pipefail
umask 077
cd "$(dirname "$0")/../.."
run=${1:?private output directory}
test -d /srv/portfolio/models/7b || { echo "Missing 7b"; exit 1; }
mkdir "$run"
dc() { docker compose --env-file /srv/portfolio/pilot.env --profile llm -f platform/vps/compose.yaml "$@"; }
pilot() { bash platform/vps/pilot.sh "$@"; }
finish() {
  if [ -e "$run/running" ]; then unlink "$run/running"; fi
  if [ -n "${watcher:-}" ]; then wait "$watcher"; fi
}
trap finish EXIT
for size in 1.5b 4b 7b; do
  echo "BEGIN $size"
  if [ ! -d "/srv/portfolio/models/$size" ]; then echo "Missing $size"; continue; fi
  test "$(awk '/MemAvailable/{print $2}' /proc/meminfo)" -gt 1048576
  pilot switch "$size" >"$run/$size-start.txt"
  cat "$run/$size-start.txt"
  # Let transient file-cache pressure settle before sending any request.
  for _ in {1..12}; do
    if awk '/^full / {split($2, a, "="); exit a[2]+0 > 1}' /proc/pressure/memory; then break; fi
    sleep 5
  done
  pids=()
  for name in web api db inference; do
    id=$(dc ps -q "$name")
    pids+=("$(docker inspect --format '{{.State.Pid}}' "$id")")
  done
  touch "$run/running"
  python3 platform/vps/resources.py "$run/running" "${pids[@]}" > "$run/$size-resources.json" &
  watcher=$!
  pilot qualify >"$run/$size.json"
  python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); assert d["chat_exact"] == 24 and d["references"] == 14' "$run/$size.json"
  finish
  unset watcher
  python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); assert all(s["oom_kills"] == 0 for s in d["services"].values())' "$run/$size-resources.json"
  echo "COMPLETE $size"
  sleep 5
done
pilot standard
echo QUALIFIED
