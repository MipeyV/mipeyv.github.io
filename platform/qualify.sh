#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
if [ "$#" = 0 ]; then
  if curl -fsS http://127.0.0.1:8765/api/health >/dev/null 2>&1; then
    echo "Stop the local application before qualifying"
    exit 1
  fi
  node platform/build.mjs --engine
  mkdir -p platform/results
  for spec in "rules cpu 4 8" "small cpu 4 8" "large cpu 4 8" "small cpu 6 12" "large cpu 6 12" "small cpu 8 24" "large cpu 8 24" "small gpu 4 8" "large gpu 4 8"; do
    set -- $spec
    systemd-run --user --scope -p "CPUQuota=${3}00%" -p "MemoryMax=${4}G" -p MemorySwapMax=0 taskset -c "0-$(($3-1))" bash platform/qualify.sh "$1" "$2" "$3"
  done
  exit
fi
export P4_DB=native P4_QUALIFY=1
. platform/local.sh
database start
trap 'database stop' EXIT
python platform/bench.py "$@"
