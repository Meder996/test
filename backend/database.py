import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path


DATABASE_PATH = Path(
    os.environ.get("DATABASE_PATH") or Path(__file__).with_name("shop.db")
)

PRODUCTS = [
    (
        "everyday-tote",
        "Everyday Canvas Tote",
        "Accessories",
        2800,
        "A sturdy, roomy carryall for market runs and everyday essentials.",
        "/static/photos/everyday-tote.jpg",
        24,
    ),
    (
        "studio-headphones",
        "Studio Wireless Headphones",
        "Tech",
        8990,
        "Comfortable over-ear sound with a clean, considered design.",
        "/static/photos/studio-headphones.jpg",
        18,
    ),
    (
        "ceramic-vase",
        "Sculpted Ceramic Vase",
        "Home",
        4200,
        "A hand-finished stoneware vase made to bring a little calm home.",
        "/static/photos/ceramic-vase.jpg",
        12,
    ),
    (
        "classic-watch",
        "Classic Everyday Watch",
        "Accessories",
        12400,
        "An easy-to-wear timepiece with a timeless face and soft leather strap.",
        "/static/photos/classic-watch.jpg",
        9,
    ),
    (
        "weekend-sneakers",
        "Weekend Canvas Sneakers",
        "Clothing",
        6800,
        "Lightweight, versatile sneakers for wherever the day takes you.",
        "/static/photos/weekend-sneakers.jpg",
        15,
    ),
    (
        "soft-knit",
        "Everyday Graphic Tee",
        "Clothing",
        4200,
        "A relaxed cotton tee with a playful graphic for easy everyday wear.",
        "/static/photos/everyday-graphic-tee.jpg",
        20,
    ),
    (
        "field-notebook",
        "Field Notes Journal Set",
        "Stationery",
        1900,
        "Three pocket-sized notebooks for ideas, lists, and little sketches.",
        "/static/photos/field-notebook.jpg",
        30,
    ),
    (
        "daily-camera",
        "Everyday Digital Camera",
        "Tech",
        9650,
        "A dependable camera for documenting the moments worth keeping.",
        "/static/photos/daily-camera.jpg",
        7,
    ),
]


@contextmanager
def get_connection():
    connection = sqlite3.connect(DATABASE_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        with connection:
            yield connection
    finally:
        connection.close()


def init_db():
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    with get_connection() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS products (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
                description TEXT NOT NULL,
                image_url TEXT NOT NULL,
                stock INTEGER NOT NULL CHECK (stock >= 0)
            );

            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_name TEXT NOT NULL,
                customer_email TEXT NOT NULL,
                shipping_address TEXT NOT NULL,
                total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS order_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
                product_id TEXT NOT NULL REFERENCES products(id),
                product_name TEXT NOT NULL,
                quantity INTEGER NOT NULL CHECK (quantity > 0),
                unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0)
            );

            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                expires_at TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            """
        )
        existing_products = connection.execute(
            "SELECT COUNT(*) FROM products"
        ).fetchone()[0]
        if existing_products == 0:
            connection.executemany(
                """
                INSERT INTO products
                    (id, name, category, price_cents, description, image_url, stock)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                PRODUCTS,
            )


def list_products(search="", category=""):
    query = "SELECT * FROM products"
    conditions = []
    parameters = []
    if search:
        pattern = f"%{search.strip()}%"
        conditions.append("(name LIKE ? OR description LIKE ? OR category LIKE ?)")
        parameters.extend((pattern, pattern, pattern))
    if category:
        conditions.append("category = ?")
        parameters.append(category)
    if conditions:
        query += " WHERE " + " AND ".join(conditions)
    query += " ORDER BY name"
    with get_connection() as connection:
        return connection.execute(query, parameters).fetchall()