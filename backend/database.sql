-- Common Ground shop - database design (SQLite)
-- This file holds the three shop tables and my own product data.
-- server.py reads this file at start. You can also open it in DB Browser for SQLite.

PRAGMA foreign_keys = ON;

-- 1. products: every item that the shop sells.
CREATE TABLE IF NOT EXISTS products (
    id           TEXT    PRIMARY KEY,           -- short name, for example 'everyday-tote'
    name         TEXT    NOT NULL,
    category     TEXT    NOT NULL,              -- my own extra column: Accessories, Tech, Home, Clothing, Stationery
    price_cents  INTEGER NOT NULL CHECK (price_cents >= 0),
    description  TEXT    NOT NULL,
    image_url    TEXT    NOT NULL,
    stock        INTEGER NOT NULL CHECK (stock >= 0)
);

-- 2. users: the customers who made an account.
CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,             -- salt + PBKDF2-SHA256 hash, never the real password
    created_at    TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. orders: who bought what and how many.
-- One checkout writes one row per product, and all rows share one reference.
-- user_id links to users.id and product_id links to products.id.
CREATE TABLE IF NOT EXISTS orders (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    reference        TEXT    NOT NULL,          -- for example 'CG-4F9A21'
    user_id          INTEGER REFERENCES users(id) ON DELETE SET NULL,
    customer_name    TEXT    NOT NULL,
    customer_email   TEXT    NOT NULL,
    shipping_address TEXT    NOT NULL,
    product_id       TEXT    NOT NULL REFERENCES products(id),
    product_name     TEXT    NOT NULL,
    quantity         INTEGER NOT NULL CHECK (quantity > 0),
    unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
    created_at       TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_orders_reference ON orders(reference);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);

-- Technical table for the login cookie. It is not part of the shop data.
CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT    PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT    NOT NULL,
    created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- My own products. INSERT OR IGNORE keeps a restart safe.
INSERT OR IGNORE INTO products (id, name, category, price_cents, description, image_url, stock) VALUES
('everyday-tote',      'Everyday Canvas Tote',       'Accessories',  2800, 'A sturdy, roomy carryall for market runs and everyday essentials.',  '/static/photos/everyday-tote.jpg',       24),
('studio-headphones',  'Studio Wireless Headphones',  'Tech',         8990, 'Comfortable over-ear sound with a clean, considered design.',        '/static/photos/studio-headphones.jpg',   18),
('ceramic-vase',       'Sculpted Ceramic Vase',      'Home',         4200, 'A hand-finished stoneware vase made to bring a little calm home.',   '/static/photos/ceramic-vase.jpg',        12),
('classic-watch',      'Classic Everyday Watch',     'Accessories', 12400, 'An easy-to-wear timepiece with a timeless face and soft strap.',     '/static/photos/classic-watch.jpg',        9),
('weekend-sneakers',   'Weekend Canvas Sneakers',    'Clothing',     6800, 'Lightweight, versatile sneakers for wherever the day takes you.',    '/static/photos/weekend-sneakers.jpg',    15),
('soft-knit',          'Everyday Graphic Tee',      'Clothing',     4200, 'A relaxed cotton tee with a playful graphic for easy everyday wear.','/static/photos/everyday-graphic-tee.jpg', 20),
('field-notebook',     'Field Notes Journal Set',    'Stationery',   1900, 'Three pocket-sized notebooks for ideas, lists, and small sketches.','/static/photos/field-notebook.jpg',       30),
('daily-camera',       'Everyday Digital Camera',    'Tech',         9650, 'A dependable camera for documenting the moments worth keeping.',     '/static/photos/daily-camera.jpg',         7);
