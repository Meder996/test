# Common Ground Shop

A small, responsive online shop built with FastAPI, SQLite, and plain HTML, CSS, and JavaScript. The catalog, bag, and order workflow work locally; checkout saves orders but does not collect payment.

## Run locally

Requires Python 3.9 or later.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
uvicorn main:app --reload
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). FastAPI's interactive API documentation is at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

The SQLite database is created as `backend/shop.db` on first launch and the initial product catalog is seeded automatically. Orders and inventory updates persist between restarts.

## Deploy to a public URL

The app is one Python service that also serves the HTML, CSS and photos. Use the `Dockerfile` in the project root. It runs the app as a non-root user, on the port in `PORT` (default 8000).

Settings come from environment variables:

| Variable | Default | Use |
| --- | --- | --- |
| `PORT` | `8000` | Port the server listens on. Most hosts set this for you. |
| `DATABASE_PATH` | `backend/shop.db` | Where the SQLite file lives. Point it to a disk on the host. |
| `COOKIE_SECURE` | `0` | Set to `1` on a public HTTPS site, so the session cookie is only sent over HTTPS. |

### Option A: Render (easiest)

1. Push this project to a GitHub repository.
2. On [render.com](https://render.com), choose **New → Blueprint**, then pick the repository. Render reads `render.yaml`.
3. Apply the blueprint. Render builds the `Dockerfile` on the **free** plan and sets `DATABASE_PATH=/data/shop.db` and `COOKIE_SECURE=1`. No card is needed.
4. Wait for the build, then open the `https://<name>.onrender.com` link. The shop is live.

Free limits: the service sleeps after 15 minutes without visitors, and it has no disk. The SQLite file is lost on each deploy or restart, so orders and accounts reset. That is fine for a demo, not for customers.

#### Keep the data (paid)

A persistent disk needs a paid instance. In `render.yaml`, change `plan: free` to `plan: starter` and add:

```yaml
    disk:
      name: shop-data
      mountPath: /data
      sizeGB: 1
```

Then apply the blueprint again in Render. The database moves to the disk and stays after each deploy.

### Option B: Any Docker host (Fly.io, Railway, a VPS)

```bash
docker build -t common-ground-shop .
docker run -d -p 8000:8000 \
  -e COOKIE_SECURE=1 \
  -e DATABASE_PATH=/data/shop.db \
  -v shop-data:/data \
  --name shop common-ground-shop
```

Then put a reverse proxy with HTTPS in front of port 8000 (Caddy, Nginx, or the host's own proxy). Keep the volume `shop-data`, or you lose orders on each restart.

### Option C: Run without Docker

```bash
cd backend
DATABASE_PATH=/var/lib/shop/shop.db COOKIE_SECURE=1 \
  ./.venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000 --proxy-headers
```

Keep one worker while the database is SQLite.

### After the first deploy

- Open `/api/health`. It must return `{"status":"ok"}`.
- Create an account and sign in on the public URL. If sign-in fails, check that `COOKIE_SECURE=1` and the site uses HTTPS.
- Copy the database file somewhere safe. It holds all orders and accounts.
- See [CHECKLIST.md](CHECKLIST.md) for what is still missing before this is a real shop (payment, email, admin, password reset).

## What's included

- Searchable, category-filtered product catalog with product photos and stock information
- Responsive storefront and persistent browser shopping bag
- Validated checkout that checks inventory and saves orders atomically
- Customer accounts with a signed-in header and a sign-in dialog
- Order lookup API and interactive API docs
- Docker server files and a free Render blueprint for a public HTTPS deploy

## Accounts

Customers can create an account from the **Sign in** button in the header. Passwords are stored as salted PBKDF2-SHA256 hashes in the `users` table. A successful sign-in sets an `HttpOnly` session cookie, and the session is stored in the `sessions` table for 7 days. Signed-in customers get their name and email filled in at checkout.

Auth endpoints:

- `POST /api/auth/register` — name, email, password (8+ characters)
- `POST /api/auth/login` — email, password
- `POST /api/auth/logout` — clears the session cookie
- `GET /api/auth/me` — current user, or `401` when signed out

Checkout is a local order workflow only: it does not process a payment, send email, or arrange shipping. Sample product photos sourced from Unsplash are included locally in `frontend/photos`, so the storefront does not depend on a remote image host.
