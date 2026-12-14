"""Database helpers.

The tables and my product data live in database.sql.
This module opens the SQLite file, creates the tables on first start,
and gives the server one place to run queries.
"""

import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path


SCHEMA_FILE = Path(__file__).with_name("database.sql")
DATABASE_PATH = Path(
    os.environ.get("DATABASE_PATH") or Path(__file__).with_name("shop.db")
)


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


def _old_orders_table(connection):
    """True when shop.db was made by the first version of the orders table."""
    columns = {
        row["name"]
        for row in connection.execute("PRAGMA table_info(orders)").fetchall()
    }
    return bool(columns) and "reference" not in columns


def init_db():
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    schema = SCHEMA_FILE.read_text(encoding="utf-8")

    with get_connection() as connection:
        if _old_orders_table(connection):
            # The first design used a separate order_items table.
            # Drop only the old order data and build the new three-table design.
            connection.executescript(
                "DROP TABLE IF EXISTS order_items;"
                "DROP TABLE IF EXISTS orders;"
            )
        connection.executescript(schema)


def list_products(search="", category=""):
    """All products, or the ones that match a search word and a category."""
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
