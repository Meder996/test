# Put the shop on a public URL

The app is one Python service. It also sends the HTML, CSS, JS and photos. The `Dockerfile` in the project root builds it. It runs as a non-root user on the port in `PORT` (default 8000).

Settings come from environment variables:

| Variable | Default | Use |
| --- | --- | --- |
| `PORT` | `8000` | Port the server listens on. Most hosts set this for you. |
| `DATABASE_PATH` | `backend/shop.db` | Where the SQLite file lives. Point it to a disk on the host. |
| `COOKIE_SECURE` | `0` | Set to `1` on a public HTTPS site, so the session cookie is only sent over HTTPS. |

## Option A: Render (easiest)

1. Push this project to a GitHub repository.
2. On render.com, choose **New → Blueprint**, then pick the repository. Render reads `render.yaml`.
3. Apply the blueprint. Render builds the `Dockerfile` on the **free** plan and sets `DATABASE_PATH=/data/shop.db` and `COOKIE_SECURE=1`. No card is needed.
4. Wait for the build, then open the `https://<name>.onrender.com` link.

Free limits: the service sleeps after 15 minutes without visitors, and it has no disk. The SQLite file is lost on each deploy or restart, so orders and accounts reset. That is fine for a demo, not for customers.

### Keep the data (paid)

A persistent disk needs a paid instance. In `render.yaml`, change `plan: free` to `plan: starter` and add:

```yaml
    disk:
      name: shop-data
      mountPath: /data
      sizeGB: 1
```

Then apply the blueprint again in Render.

## Option B: Any Docker host

```bash
docker build -t common-ground-shop .
docker run -d -p 8000:8000 \
  -e COOKIE_SECURE=1 \
  -e DATABASE_PATH=/data/shop.db \
  -v shop-data:/data \
  --name shop common-ground-shop
```

Put a reverse proxy with HTTPS in front of port 8000 (Caddy, Nginx, or the host's own proxy). Keep the volume `shop-data`, or you lose orders on each restart.

## Option C: Run without Docker

```bash
cd backend
DATABASE_PATH=/var/lib/shop/shop.db COOKIE_SECURE=1 \
  ./.venv/bin/uvicorn server:app --host 127.0.0.1 --port 8000 --proxy-headers
```

Keep one worker while the database is SQLite.

## Cloudflare Pages

Cloudflare Pages serves files only. It cannot run Python or SQLite, so it cannot host `server.py`. Use Pages only if you move the backend to Cloudflare Workers with a D1 database, or keep the whole app on one Python host from the options above.

## After the first deploy

- Open `/api/health`. It must return `{"status":"ok"}`.
- Create an account and sign in on the public URL. If sign-in fails, check that `COOKIE_SECURE=1` and that the site uses HTTPS.
- Copy the database file somewhere safe. It holds all orders and accounts.
- See [CHECKLIST.md](CHECKLIST.md) for what is still missing before this is a real shop.
