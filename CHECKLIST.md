# Real app checklist

Status of this shop. `[x]` = done and checked. `[ ]` = not done yet.

## 1. Works now

- [x] Product catalog with search and category filter
- [x] Shopping bag saved in the browser (localStorage)
- [x] Checkout that checks stock and saves the order in one transaction
- [x] Stock goes down after each order
- [x] Order lookup endpoint: `GET /api/orders/{reference}`
- [x] Customer accounts: register page, sign in, sign out, 7-day session
- [x] Passwords stored as salted PBKDF2-SHA256 hashes
- [x] Session token stored as a hash in the database
- [x] Server input checks on every form (email, name, address, quantity)
- [x] `HttpOnly` and `SameSite=Lax` session cookie
- [x] Health endpoint for hosting: `GET /api/health`
- [x] Server files: `Dockerfile`, `.dockerignore`, `render.yaml`
- [x] Database path and secure-cookie flag set by environment variables
- [x] Works on a public URL over HTTPS (with `COOKIE_SECURE=1`)

## 2. School criteria

- [x] `index.html`, `css/style.css`, `js/shop-api.js`, `register.html`
- [x] `server.py`, `database.sql` with my 8 products
- [x] `images/diagram.png`, `images/database.png`
- [x] `README.md` with the 5 sections
- [x] 3 tables: `products`, `users`, `orders`, with keys and links
- [x] 5 SQL queries in the README
- [ ] Your student code in the README title line
- [ ] Send the GitHub link in the portal

## 3. Must finish before you call it a real shop

- [ ] **Payment.** Checkout saves the order but takes no money. Add a payment provider (for example Stripe Checkout). Confirm the order only after the provider says the payment succeeded.
- [ ] **Order confirmation email.** The page says an email "would be sent". Send it for real (for example Resend or Postmark).
- [ ] **Admin view.** You cannot see orders in the browser. Add a protected page that lists orders and lets you change stock.
- [ ] **Password reset.** A customer who forgets the password cannot get back in. Add a reset link sent by email.
- [ ] **Rate limits.** Nothing stops many login or register tries. Add a limit per IP (for example `slowapi`).
- [ ] **Own product photos and real prices.** The 8 products are demo data. Replace them and load your own catalog.
- [ ] **Legal pages.** Add terms, privacy policy, shipping and return policy, and a company address.
- [ ] **Tax and shipping rules.** The page says they are "calculated separately". Add real rules or a flat rate.
- [ ] **Backups.** The SQLite file is the whole shop. Copy it to storage every day and test a restore.
- [ ] **Error monitoring.** Add Sentry or similar, so you see errors from real users.

## 4. Should finish soon after launch

- [ ] Custom domain and correct HTTPS certificate
- [ ] `robots.txt`, sitemap, and real page titles and descriptions for search engines
- [ ] Email check on sign-up (confirm the address is real)
- [ ] "My orders" page for signed-in customers
- [ ] Contact page and support inbox
- [ ] Simple analytics (for example Plausible) to see visits and orders
- [ ] Tests for order and auth endpoints, and a check that runs on each deploy
- [ ] Load your own photos in a smaller size, so pages load fast on phones

## 5. Before you grow past one server

- [ ] Move from SQLite to PostgreSQL (one server can write safely; two cannot)
- [ ] Move product photos to object storage or a CDN
- [ ] Add more than one app worker only after the database change
- [ ] Add a queue for emails and other slow work
