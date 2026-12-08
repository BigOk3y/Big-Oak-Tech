# BIG OAK TECHNOLOGIES, Growth Audit server
#
#   docker build -t big-oak .
#   docker run -d -p 8787:8787 -v big-oak-data:/data \
#     -e ADMIN_TOKEN=$(openssl rand -hex 16) big-oak
#
# The marketing pages are static, but the audit, the report links and the
# dashboard need this process and one SQLite file. Everything the server
# needs is in this folder already: no install step, no build step, no
# dependencies.

FROM oven/bun:1.4.2

WORKDIR /app

# Bind to every interface inside the container; the host publishes one port.
# DATA_DIR points at the mounted volume so the database survives a redeploy.
ENV HOST=0.0.0.0 \
    PORT=8787 \
    DATA_DIR=/data

# --chown sets ownership as the files land in the layer. A separate
# `chown -R /app` would rewrite every file into a second layer holding a full
# copy of the site, so the image would carry it twice.
COPY --chown=bun:bun . .

# The process runs unprivileged, and the site itself is never written to at
# runtime, so /data is the only path that needs to be writable. It is created
# and handed to that user before it is declared a volume, so a fresh named
# volume inherits the ownership and SQLite can create its database there.
RUN mkdir -p /data && chown bun:bun /data

VOLUME ["/data"]
USER bun

EXPOSE 8787

# The server answers /healthz with {"ok":true} before it touches SQLite.
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD ["bun", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

CMD ["bun", "run", "server.ts"]
