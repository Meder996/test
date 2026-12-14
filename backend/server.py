"""Common Ground shop - backend server.

Run it with:  uvicorn server:app --reload

The server does three jobs:
1. Sends the frontend files (HTML, CSS, JS, photos) to the browser.
2. Answers the /api/... requests from js/shop-api.js.
3. Reads and writes the SQLite database through database.py and database.sql.
"""

import os
import re
import secrets
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

from fastapi import Cookie, FastAPI, HTTPException, Query, Response
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from auth import (
    SESSION_COOKIE,
    SESSION_DAYS,
    create_session,
    delete_session,
    hash_password,
    user_from_session,
    verify_password,
)
from database import get_connection, init_db, list_products


FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"
EMAIL_PATTERN = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")
# Set COOKIE_SECURE=1 when the site is served over HTTPS.
COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "0").lower() in {"1", "true", "yes"}


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Common Ground Shop", version="1.0.0", lifespan=lifespan)
app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")


class OrderItemRequest(BaseModel):
    product_id: str = Field(min_length=1, max_length=80)
    quantity: int = Field(ge=1, le=20)


class OrderCreateRequest(BaseModel):
    customer_name: str = Field(min_length=2, max_length=100)
    customer_email: str = Field(min_length=5, max_length=254)
    shipping_address: str = Field(min_length=8, max_length=500)
    items: list[OrderItemRequest]


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=200)


class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=1, max_length=200)


def product_response(product):
    return {
        "id": product["id"],
        "name": product["name"],
        "category": product["category"],
        "price_cents": product["price_cents"],
        "description": product["description"],
        "image_url": product["image_url"],
        "stock": product["stock"],
    }


# ---------------------------------------------------------------- pages


@app.get("/", include_in_schema=False)
def storefront():
    return FileResponse(FRONTEND_DIR / "index.html")


@app.get("/register", include_in_schema=False)
def register_page():
    return FileResponse(FRONTEND_DIR / "register.html")


@app.get("/api/health")
def health():
    return {"status": "ok"}


# ---------------------------------------------------------------- accounts


def set_session_cookie(response: Response, token: str):
    response.set_cookie(
        key=SESSION_COOKIE,
        value=token,
        max_age=SESSION_DAYS * 24 * 60 * 60,
        httponly=True,
        samesite="lax",
        secure=COOKIE_SECURE,
        path="/",
    )


@app.get("/api/auth/me")
def current_account(session: Optional[str] = Cookie(default=None)):
    user = user_from_session(session)
    if user is None:
        raise HTTPException(status_code=401, detail="You are not signed in.")
    return {"id": user["id"], "name": user["name"], "email": user["email"]}


@app.post("/api/auth/register", status_code=201)
def register(payload: RegisterRequest, response: Response):
    name = payload.name.strip()
    # An email is never case sensitive, so store it in small letters.
    email = payload.email.strip().lower()
    if len(name) < 2:
        raise HTTPException(status_code=422, detail="Enter your name.")
    if not EMAIL_PATTERN.fullmatch(email):
        raise HTTPException(status_code=422, detail="Enter a valid email address.")

    with get_connection() as connection:
        existing = connection.execute(
            "SELECT 1 FROM users WHERE email = ?", (email,)
        ).fetchone()
        if existing is not None:
            raise HTTPException(
                status_code=409, detail="An account with this email already exists."
            )
        cursor = connection.execute(
            "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
            (name, email, hash_password(payload.password)),
        )
        user_id = cursor.lastrowid

    set_session_cookie(response, create_session(user_id))
    return {"id": user_id, "name": name, "email": email}


@app.post("/api/auth/login")
def login(payload: LoginRequest, response: Response):
    email = payload.email.strip().lower()
    with get_connection() as connection:
        user = connection.execute(
            "SELECT id, name, email, password_hash FROM users WHERE email = ?",
            (email,),
        ).fetchone()

    if user is None or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")

    set_session_cookie(response, create_session(user["id"]))
    return {"id": user["id"], "name": user["name"], "email": user["email"]}


@app.post("/api/auth/logout")
def logout(response: Response, session: Optional[str] = Cookie(default=None)):
    delete_session(session)
    response.delete_cookie(SESSION_COOKIE, path="/")
    return {"status": "signed out"}


# ---------------------------------------------------------------- catalog


@app.get("/api/products")
def products(
    search: str = Query(default="", max_length=100),
    category: str = Query(default="", max_length=50),
):
    return [product_response(product) for product in list_products(search, category)]


@app.get("/api/categories")
def categories():
    with get_connection() as connection:
        rows = connection.execute(
            "SELECT DISTINCT category FROM products ORDER BY category"
        ).fetchall()
    return [row["category"] for row in rows]


# ---------------------------------------------------------------- orders


@app.post("/api/orders", status_code=201)
def create_order(
    order: OrderCreateRequest,
    session: Optional[str] = Cookie(default=None),
):
    if not order.items:
        raise HTTPException(status_code=422, detail="Add at least one item to your order.")
    if len(order.items) > 20:
        raise HTTPException(
            status_code=422, detail="An order can contain up to 20 different products."
        )

    email = order.customer_email.strip().lower()
    if not EMAIL_PATTERN.fullmatch(email):
        raise HTTPException(status_code=422, detail="Enter a valid email address.")

    customer_name = order.customer_name.strip()
    shipping_address = order.shipping_address.strip()
    if len(customer_name) < 2:
        raise HTTPException(status_code=422, detail="Enter your name.")
    if len(shipping_address) < 8:
        raise HTTPException(status_code=422, detail="Enter a complete shipping address.")

    product_ids = [item.product_id for item in order.items]
    if len(product_ids) != len(set(product_ids)):
        raise HTTPException(
            status_code=422, detail="Each product can only appear once in an order."
        )

    user = user_from_session(session)
    user_id = user["id"] if user else None
    reference = f"CG-{secrets.token_hex(3).upper()}"
    total_cents = 0
    first_order_id = None

    with get_connection() as connection:
        connection.execute("BEGIN IMMEDIATE")

        for item in order.items:
            product = connection.execute(
                "SELECT * FROM products WHERE id = ?", (item.product_id,)
            ).fetchone()
            if product is None:
                raise HTTPException(
                    status_code=404, detail="One of the selected products is unavailable."
                )
            if item.quantity > product["stock"]:
                raise HTTPException(
                    status_code=409,
                    detail=f"Only {product['stock']} left in stock for {product['name']}.",
                )

            total_cents += product["price_cents"] * item.quantity

            cursor = connection.execute(
                """
                INSERT INTO orders
                    (reference, user_id, customer_name, customer_email, shipping_address,
                     product_id, product_name, quantity, unit_price_cents)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    reference,
                    user_id,
                    customer_name,
                    email,
                    shipping_address,
                    product["id"],
                    product["name"],
                    item.quantity,
                    product["price_cents"],
                ),
            )
            if first_order_id is None:
                first_order_id = cursor.lastrowid

            connection.execute(
                "UPDATE products SET stock = stock - ? WHERE id = ?",
                (item.quantity, product["id"]),
            )

    return {
        "reference": reference,
        "order_id": first_order_id,
        "total_cents": total_cents,
        "item_count": len(order.items),
        "status": "confirmed",
        "message": "Your order is confirmed. No payment has been collected.",
    }


@app.get("/api/orders/{reference}")
def get_order(reference: str):
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT id, reference, user_id, customer_name, customer_email, shipping_address,
                   product_id, product_name, quantity, unit_price_cents, created_at
            FROM orders
            WHERE reference = ?
            ORDER BY id
            """,
            (reference.strip().upper(),),
        ).fetchall()

    if not rows:
        raise HTTPException(status_code=404, detail="Order not found.")

    first = rows[0]
    return {
        "reference": first["reference"],
        "order_id": first["id"],
        "user_id": first["user_id"],
        "customer_name": first["customer_name"],
        "customer_email": first["customer_email"],
        "shipping_address": first["shipping_address"],
        "created_at": first["created_at"],
        "total_cents": sum(row["unit_price_cents"] * row["quantity"] for row in rows),
        "items": [
            {
                "product_id": row["product_id"],
                "product_name": row["product_name"],
                "quantity": row["quantity"],
                "unit_price_cents": row["unit_price_cents"],
            }
            for row in rows
        ],
    }
