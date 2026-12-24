#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
export P4_DB=native P4_QUALIFY=1
. platform/local.sh
if [ "$#" = 0 ]; then
  if curl -sf http://127.0.0.1:8765/api/health >/dev/null; then echo 'Stop the application first'; exit 1; fi
  node platform/build.mjs
  sha256sum --quiet -c platform/review/freeze.sha256
  mkdir -p platform/review/results
  for device in gpu cpu6 cpu4; do
    for size in rules small medium large; do
      bash platform/review/run.sh "$device" "$size"
    done
  done
elif [ "$#" = 2 ]; then
  read -r n mem < <(python -c 'import json,sys; print(*json.load(open("platform/review/protocol.json"))["devices"][sys.argv[1]])' "$1")
  systemd-run --user --scope -p "CPUQuota=${n}00%" -p "MemoryMax=${mem}G" -p MemorySwapMax=0 taskset -c "0-$(($n-1))" bash platform/review/run.sh "$1" "$2" scoped
else
  sha256sum --quiet -c platform/review/freeze.sha256
  if pg_ctl -D "$P4_HOME/pg" status >/dev/null; then echo 'Stop native DB first'; exit 1; fi
  export P4_KEY_FILE="$P4_HOME/benchmark.key" PYTHONPATH="$PWD/platform"
  openssl rand -hex 32 > "$P4_KEY_FILE"
  database start
  trap 'database stop; unlink "$P4_KEY_FILE"' EXIT
  python platform/review/run.py "$1" "$2"
fi
