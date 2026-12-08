# Deploying the audit server

The marketing pages are static files, but the audit, the shareable report
links and the dashboard need `server.ts` running, and they need one SQLite
file that survives a restart. This folder has a `Dockerfile` for that: one
process, one volume, no dependencies and no build step.

Nothing in `audit.ts` or `db.ts` is container-specific. The server reads its
location from the environment, so the same image runs on any host that gives
it a persistent volume.

---

## Required environment variables

| Variable | Value in a container | Required | Purpose |
|---|---|---|---|
| `ADMIN_TOKEN` | your own secret, 12+ characters | **yes** | Password for `/dashboard.html`. The process exits if it is missing, empty, `oak-demo`, or under 12 characters. |
| `DATA_DIR` | `/data` | yes in Docker | Folder holding `oak.sqlite`. Set by the image; point it at the mounted volume. |
| `HOST` | `0.0.0.0` | yes in Docker | Bind address. `127.0.0.1` inside a container makes the server unreachable from outside it. |
| `PORT` | `8787` | no | HTTP port. Most hosts inject their own; the server accepts whatever is set. |
| `WA_NUMBER` | `97466496866` | no | WhatsApp number every handoff link uses, international format without `+`. |

Generate the token with `openssl rand -hex 16`. Never commit it: `.env` is
gitignored and `.dockerignore` keeps it out of the image. Bun reads a `.env`
file if one is present, so a VPS can use one instead of `-e` flags.

## The volume

Mount it at **`/data`**, exactly matching `DATA_DIR`. The image creates
`/data` and gives it to the unprivileged `bun` user before declaring it a
volume, so a fresh named volume inherits the right ownership and SQLite can
write its database, `-wal` and `-shm` files.

Keep `/data` on a real persistent volume, not a container layer. Without one
the database is recreated empty on every deploy and every report link you
have shared returns "Report not found". Back it up by copying
`oak.sqlite` while the container is stopped, or with `sqlite3 oak.sqlite
".backup /backup/oak.sqlite"` while it runs.

---

## Build and run

```bash
docker build -t big-oak .
docker run -d --name big-oak \
  -p 8787:8787 \
  -v big-oak-data:/data \
  -e ADMIN_TOKEN="$(openssl rand -hex 16)" \
  --restart unless-stopped \
  big-oak
```

Check it:

```bash
curl -s localhost:8787/healthz          # {"ok":true,"uptime":1.2}
curl -s -o /dev/null -w '%{http_code}\n' localhost:8787/audit.html
curl -s -X POST localhost:8787/api/audit \
  -H 'content-type: application/json' -d '{"url":"example.com"}'
```

`/healthz` is what the image's `HEALTHCHECK` polls every 30 seconds, and it
is also the right probe for a platform's own health check: it does not touch
SQLite, so it stays cheap and never fails because of a slow disk.

On a plain VPS without Docker:

```bash
ADMIN_TOKEN=$(openssl rand -hex 16) DATA_DIR=/var/lib/bigoak PORT=8787 HOST=0.0.0.0 bun run server.ts
```

Point Caddy or nginx at `127.0.0.1:8787` and keep `HOST=127.0.0.1` there, so
only the proxy is exposed; use `0.0.0.0` only when the container runtime
needs it.

## Serving the site from Netlify and the API from here

If the static pages stay on Netlify, the browser must still call `/api/*` on
the same origin. Add a forced proxy rule so Netlify forwards those paths to
this container instead of answering them itself:

```
/api/*  https://your-app-host.example.com/api/:splat  200!
```

Netlify runs `_redirects` top to bottom, so keep that rule above any
catch-all. Proxies pass every method through, so `POST /api/audit` and
`POST /api/lead` work unchanged, and `audit.js`, `report.js` and
`dashboard.js` need no edits because they already use relative paths.

The dashboard is reachable either directly on the container
(`/dashboard.html`, token in the `x-admin-token` header) or through the same
proxy at `/api/admin/*`.
