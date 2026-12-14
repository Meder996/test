# Common Ground – My Online Shop

Student code: ____________ &nbsp;&nbsp; My shop sells: useful, well-made everyday things — bags, tech, home, clothing and stationery.

Common Ground is a small online shop. The frontend is plain HTML, CSS and JavaScript. The backend is Python (FastAPI). The database is SQLite. Every product on the page comes from the database, and every order is saved back into it.

## How to run it

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn server:app --reload
```

Open http://127.0.0.1:8000. The database file `backend/shop.db` is made from `database.sql` on the first start.

---

## 1. My files

| File | Part | What it does |
| --- | --- | --- |
| `index.html` | Frontend | The shop page: hero, product grid, bag dialog and sign-in dialog. It holds no product data. |
| `register.html` | Frontend | The "create an account" page. It sends the form to `/api/auth/register`. |
| `css/style.css` | Frontend | All the colours, fonts, grids, dialogs and the phone layout. |
| `js/shop-api.js` | Frontend | Every `fetch()` call to the backend lives here: products, orders, register, login, logout. |
| `js/app.js` | Frontend | Draws the product cards, runs the search, the category filter and the bag, and fills in the checkout form. |
| `server.py` | Backend | The FastAPI app. It sends the pages, answers `/api/...`, checks every input and writes the order. |
| `database.py` | Backend | Opens `shop.db`, creates the tables and runs the product queries. |
| `auth.py` | Backend | Hashes the passwords and makes and checks the login cookie. |
| `database.sql` | Database | The three tables with their keys, plus my own 8 products. |
| `shop.db` | Database | The real SQLite file. `server.py` builds it from `database.sql`. |

How the parts connect:

- The browser opens `/`, and `server.py` sends `index.html`.
- `index.html` loads `css/style.css`, `js/shop-api.js` and `js/app.js`.
- `js/app.js` asks `js/shop-api.js` for the products, and `shop-api.js` sends `GET /api/products`.
- `server.py` runs `SELECT * FROM products` in `shop.db` and sends the rows back as JSON.
- `app.js` turns that JSON into the product cards you see.

## 2. Diagram

excalidraw.com: 3 boxes (Frontend, Backend, Database) and 4 arrows: request, SQL query, rows, response.

![Frontend, backend and database with the four arrows](images/diagram.png)

**My diagram in words:** The frontend asks the backend for data with a request, and the backend asks the database with a SQL query. The database sends the rows back, the backend turns them into JSON, and the frontend draws them on the page.

## 3. Database

dbdiagram.io: 3 tables – products, users, orders. The picture below is my design.

![The three tables with their keys and links](images/database.png)

My extra column in `products` is **`category`** (Accessories, Tech, Home, Clothing, Stationery). I also added `stock`, so the shop can stop a sale when an item is sold out.

```dbml
Table users {
  id integer [primary key]
  name text
  email text [unique]
  password_hash text
  created_at text
}

Table products {
  id text [primary key]
  name text
  category text
  price_cents integer
  description text
  image_url text
  stock integer
}

Table orders {
  id integer [primary key]
  reference text
  user_id integer [ref: > users.id]
  customer_name text
  customer_email text
  shipping_address text
  product_id text [ref: > products.id]
  product_name text
  quantity integer
  unit_price_cents integer
  created_at text
}
```

| Code | Meaning |
| --- | --- |
| `[primary key]` | a different number for every row |
| `text` / `integer` | words / numbers |
| `[ref: > users.id]` | a link to another table (an arrow) |

**1. What does each table store?**

- `products` stores what the shop sells: the name, the category, the price in cents, the description, the photo path and how many are in stock.
- `users` stores one row for each customer account: the name, the email, the password hash and the date the account was made.
- `orders` stores what a customer bought: who bought it (`user_id`), which product (`product_id`), how many, the price at that moment, the shipping address and the order reference.

**2. What is a primary key? Example from your tables.**

A primary key is the column that names one row and never repeats. In `users` the primary key is `id`: user 1 is one person, and no other row can have `1`. In `products` the primary key is `id` too, but it is text, for example `everyday-tote`. In `orders` the primary key is `id`, the number of that order line. `email` has `[unique]` as well, so two accounts can never use the same email.

**3. How does the table orders connect users and products?**

`orders` holds two foreign keys. `user_id` points to `users.id`, so I know who ordered. `product_id` points to `products.id`, so I know what was ordered. `quantity` says how many. That is how the table joins the two sides: one user can have many orders, and one product can be in many orders. One checkout writes one row per product, and all rows of that checkout share the same `reference` (for example `CG-4F9A21`).

## 4. SQL queries

| Task | SQL query |
| --- | --- |
| Show all products | `SELECT * FROM products;` |
| Show products cheaper than $50 | `SELECT name, price_cents FROM products WHERE price_cents < 5000;` |
| Show products from cheap to expensive | `SELECT name, price_cents FROM products ORDER BY price_cents ASC;` |
| Add a new user | `INSERT INTO users (name, email, password_hash) VALUES ('Sara', 'sara@example.com', 'pbkdf2_sha256$...');` |
| Show all orders of user 1 | `SELECT * FROM orders WHERE user_id = 1;` |

Prices are stored in cents (`2800` = $28.00), so the shop never loses money to rounding.

## 5. In my words

**1. What does the frontend of my shop do?**

The frontend is what the customer sees and touches. `index.html` holds the structure: the header, the hero, the product grid, the bag and the sign-in dialog. `css/style.css` makes it look like a real shop and keeps it usable on a phone. `js/app.js` draws the product cards, filters them by search and category, keeps the bag and fills in the checkout form. `js/shop-api.js` is the only file that talks to the server. The frontend does not know any product by itself — it asks the backend and shows what comes back.

**2. What does the backend of my shop do?**

`server.py` is the backend. It sends the pages to the browser, and it answers the `/api/...` requests. It checks every input again, because the browser check can be turned off: the email must look like an email, the password must have 8 characters, the address must be long enough, and the quantity must be at least 1. It asks the database for the products, saves new orders, takes the bought items off the stock, and creates and checks the login cookie. It always sends JSON back, and it uses the right status codes: `201` for a new order, `401` for a wrong password, `409` for an item that is sold out.

**3. Why does my shop need a database?**

The database is the memory of the shop. A web page forgets everything when you close it, so products, accounts and orders must live somewhere that stays. The database also keeps the data correct and in one place: if two people buy the last vase, the stock check inside the same transaction stops the second sale. And because the products come from `products` and not from the HTML, I can change a price in `shop.db` and the page shows the new price after a refresh.

**4. What happens when a user clicks "Register"? Write the steps.**

1. On `register.html` the browser checks the form: name, a real-looking email, and a password of 8 characters or more in both fields.
2. `js/shop-api.js` sends `POST /api/auth/register` with the name, email and password as JSON.
3. `server.py` cleans the email and makes it lowercase, then checks it again.
4. `database.py` asks `users` if that email already exists. If it does, the server sends `409` and the page shows "An account with this email already exists."
5. `auth.py` makes a random salt and hashes the password with PBKDF2-SHA256. Only the hash goes into the `users` table, never the password.
6. The server saves the new row, gets the new `id`, and creates a session token. It stores only the hash of the token in `sessions`, and sends the token in an `HttpOnly` cookie.
7. The page opens the shop again, and the header shows the first name of the customer. The next order saves that `user_id` in `orders`.

**5. What was the most difficult part? How did I solve it?**

The most difficult part was the bag and the order. The bag lives in the browser, and the stock lives in the database, so the two can disagree. At first I checked the stock only in the browser. Then a product could be sold twice, and the page could also offer 30 items when only 3 were left. I solved it in the backend: `POST /api/orders` opens a transaction, reads the real stock for every product inside the transaction, refuses the order with `409` when the quantity is too high, and only then writes the order rows and lowers the stock. I also put all the `fetch()` calls into one file, `js/shop-api.js`, so the frontend never sends a request in two different ways.
