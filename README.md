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

## What's included

- Searchable, category-filtered product catalog with product photos and stock information
- Responsive storefront and persistent browser shopping bag
- Validated checkout that checks inventory and saves orders atomically
- Order lookup API and interactive API docs

Checkout is a local order workflow only: it does not process a payment, send email, or arrange shipping. Sample product photos sourced from Unsplash are included locally in `frontend/photos`, so the storefront does not depend on a remote image host.
