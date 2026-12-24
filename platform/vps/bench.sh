#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
export P4_DB=native P4_QUALIFY=1 P4_CPU_PILOT=1 P4_MODEL=large
. platform/local.sh
if [ "$#" = 0 ]; then
  node platform/build.mjs
  exec systemd-run --user --scope -p CPUQuota=600% -p MemoryMax=12G -p MemorySwapMax=0 taskset -c 0-5 bash platform/vps/bench.sh scoped
fi
if pg_ctl -D "$P4_HOME/pg" status >/dev/null || curl -s http://127.0.0.1:8765/ >/dev/null || pgrep -x llama-server >/dev/null; then
  echo 'Stop portfolio and inference first'; exit 1
fi
export P4_KEY_FILE="$P4_HOME/pilot.key" PYTHONPATH="$PWD/platform"
openssl rand -hex 32 > "$P4_KEY_FILE"
database start
trap 'database stop; unlink "$P4_KEY_FILE"' EXIT
python -u platform/vps/bench.py
