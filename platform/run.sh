#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
. platform/local.sh

stop_process() {
  local file="$P4_HOME/$1.pid"
  if [ -f "$file" ]; then
    local pid
    pid=$(cat "$file")
    if [ -r "/proc/$pid/comm" ] && grep -qFx "$2" "/proc/$pid/comm" && [ "$(readlink "/proc/$pid/cwd")" = "$PWD" ]; then
      kill "$pid"
      for i in {1..100}; do
        kill -0 "$pid" 2>/dev/null || break
        sleep .1
      done
    fi
    unlink "$file"
  fi
}
stop() {
  stop_process api uvicorn
  stop_process model llama-server
  if [ -f "$P4_HOME/inference.key" ]; then unlink "$P4_HOME/inference.key"; fi
  database stop
}
case "${1:-start}" in
  stop) stop; exit;;
  status) curl -fsS http://127.0.0.1:8765/api/health; echo; exit;;
  start) ;;
  *) echo "Use start, stop or status"; exit 1;;
esac
if curl -fsS http://127.0.0.1:8765/api/health 2>/dev/null; then echo; exit; fi
if [ -f "$P4_HOME/api.pid" ]; then
  stop_process api uvicorn
  stop_process model llama-server
fi
if [ ! -x .venv/bin/python ]; then python3 -m venv .venv; fi
python -m pip install -q --disable-pip-version-check -r platform/requirements.txt
[ -x node_modules/.bin/vite ] || npm ci
node_modules/.bin/tsc -p platform
node platform/build.mjs
database start
trap 'stop' ERR
export P4_MODEL="${P4_MODEL:-small}"
if [ "$P4_MODEL" != off ]; then
  export P4_KEY_FILE="$P4_HOME/inference.key"
  openssl rand -hex 32 > "$P4_KEY_FILE"
  if ! python platform/model.py "$P4_MODEL" "${P4_DEVICE:-cpu}" "${P4_THREADS:-4}"; then
    echo "Local model unavailable. Deterministic mode."
    export P4_MODEL=off
  fi
fi
setsid uvicorn api:app --app-dir platform --host 127.0.0.1 --port 8765 --no-access-log --no-proxy-headers --log-level critical --limit-concurrency 16 --timeout-keep-alive 4 </dev/null > /dev/null 2>&1 &
echo $! > "$P4_HOME/api.pid"
for i in {1..60}; do
  if curl -fsS http://127.0.0.1:8765/api/health 2>/dev/null; then
    echo; echo "http://127.0.0.1:8765/"
    exit
  fi
  kill -0 "$(cat "$P4_HOME/api.pid")" 2>/dev/null || break
  sleep .5
done
echo "Startup failed"
stop
exit 1
