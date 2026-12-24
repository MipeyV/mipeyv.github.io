FROM node:24.24.0-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS node
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN VITE_P4_VPS=true node platform/build.mjs

FROM python:3.12-slim-bookworm@sha256:632b142d1919e68b62ff253ce73cec78dc0ea7ae7809f096f50e36311ac3d0b2 AS api
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 OMP_THREAD_LIMIT=1 OPENBLAS_NUM_THREADS=1
RUN rm /etc/apt/sources.list.d/debian.sources && \
    echo 'deb [check-valid-until=no] https://snapshot.debian.org/archive/debian/20261215T000000Z/ bookworm main' >/etc/apt/sources.list && \
    apt-get update && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-fra tesseract-ocr-eng libstdc++6 libatomic1 libgomp1 libglib2.0-0 && \
    rm -rf /var/lib/apt/lists/*
COPY platform/requirements.txt .
RUN pip install --no-cache-dir --disable-pip-version-check -r requirements.txt
COPY --from=node /usr/local/bin/node /usr/local/bin/
COPY --from=node /app/platform/.runtime/engine platform/.runtime/engine
COPY experiments/p34r1/config.json experiments/p34r1/
COPY platform/api.py platform/model.py platform/rag.py platform/
USER 10001:10001
RUN node --version && python -c "import cv2, psycopg" && tesseract --list-langs
CMD ["uvicorn","api:app","--app-dir","platform","--host","0.0.0.0","--port","8000","--no-proxy-headers","--no-access-log","--log-level","critical","--limit-concurrency","16","--timeout-keep-alive","4","--timeout-graceful-shutdown","36"]

FROM caddy:2-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0 AS web
RUN mkdir -p /data/caddy /config/caddy && chown -R 10001:10001 /data /config
COPY --from=node /app/platform/.runtime/web/ /srv/
COPY platform/vps/Caddyfile /etc/caddy/Caddyfile
USER 10001:10001
