# Sourced by run.sh and the qualification scripts from the repository root.
set -eu
umask 077
export P4_HOME="$PWD/platform/.runtime"
mkdir -p "$P4_HOME"
if [ -f platform/.env ] && [ -z "${P4_QUALIFY:-}" ]; then . platform/.env; fi
if [ -d "$HOME/.cache/portfolio-node24/node-v24.24.0-linux-x64/bin" ]; then
  export PATH="$HOME/.cache/portfolio-node24/node-v24.24.0-linux-x64/bin:$PATH"
fi
sys="$HOME/.cache/portfolio-p4/sys/usr"
if [ -d "$sys" ]; then
  export LD_LIBRARY_PATH="$sys/lib/x86_64-linux-gnu:${LD_LIBRARY_PATH:-}"
  export TESSDATA_PREFIX="$sys/share/tesseract-ocr/5/tessdata"
  export PATH="$sys/bin:$sys/lib/postgresql/16/bin:$PATH"
fi
export PATH="$PWD/.venv/bin:$PATH"
export OMP_THREAD_LIMIT=1 OPENBLAS_NUM_THREADS=1
ulimit -c 0
db="${P4_DB:-compose}"
if [ "$db" = native ]; then
  export PGHOST="$P4_HOME" PGDATABASE=postgres PGUSER=portfolio
else
  [ -s "$P4_HOME/password" ] || openssl rand -hex 24 > "$P4_HOME/password"
  export P4_PASSWORD="$(cat "$P4_HOME/password")"
  export PGHOST=127.0.0.1 PGPORT=15437 PGUSER=portfolio PGDATABASE=portfolio PGPASSWORD="$P4_PASSWORD"
fi
database() {
  if [ "$db" = native ]; then
    data="$P4_HOME/pg"
    if [ "$1" = start ]; then
      [ -d "$data" ] || initdb -A trust -U portfolio --locale=C.UTF-8 -D "$data" >/dev/null
      pg_ctl -D "$data" status >/dev/null || pg_ctl -D "$data" -l "$P4_HOME/postgres.log" -o "-c listen_addresses='' -k $P4_HOME -c jit=off" -w start
    else
      pg_ctl -D "$data" -m fast -w stop
    fi
  elif [ "$1" = start ]; then
    docker compose -f platform/compose.yaml up -d --wait
  else
    docker compose -f platform/compose.yaml down
  fi
}
