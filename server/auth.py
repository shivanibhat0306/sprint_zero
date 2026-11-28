"""Signup, login, and the self-issued JWT (HS256, 7-day expiry)."""
import os
from datetime import datetime, timedelta, timezone
from typing import Any

import bcrypt
import jwt
from fastapi import APIRouter, Body, Depends, Request

from db import create_starter_categories, get_db, new_id, now_iso
from errors import ApiError, as_object, bad_request

JWT_SECRET = os.environ.get("JWT_SECRET", "sprint-zero-dev-secret")
TOKEN_DAYS = 7

router = APIRouter(prefix="/auth")


def unauthorized():
    return ApiError(401, "unauthorized", "Authentication required.")


def hash_password(password):
    # bcrypt only uses the first 72 bytes; truncate explicitly so it never errors.
    return bcrypt.hashpw(password.encode("utf-8")[:72], bcrypt.gensalt()).decode("utf-8")


def check_password(password, password_hash):
    return bcrypt.checkpw(password.encode("utf-8")[:72], password_hash.encode("utf-8"))


def make_token(user_id):
    expires = datetime.now(timezone.utc) + timedelta(days=TOKEN_DAYS)
    return jwt.encode({"sub": user_id, "exp": expires}, JWT_SECRET, algorithm="HS256")


def public_user(row):
    return {"id": row["id"], "email": row["email"], "created_at": row["created_at"]}


def current_user(request: Request, conn=Depends(get_db)):
    """Dependency for protected routes. Returns the user row or raises 401."""
    header = request.headers.get("authorization", "")
    scheme, _, token = header.partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        raise unauthorized()
    try:
        claims = jwt.decode(token.strip(), JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise unauthorized()
    user = conn.execute("SELECT * FROM users WHERE id = ?", (claims.get("sub"),)).fetchone()
    if user is None:
        raise unauthorized()
    return user


@router.post("/signup", status_code=201)
def signup(payload: Any = Body(None), conn=Depends(get_db)):
    data = as_object(payload)
    email = data.get("email")
    email = email.strip().lower() if isinstance(email, str) else ""
    password = data.get("password")
    if not email:
        raise bad_request("Email is required.")
    if not isinstance(password, str) or len(password) < 8:
        raise bad_request("Password must be at least 8 characters")
    if conn.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
        raise ApiError(409, "email_taken", "Email already in use")

    user_id = new_id()
    conn.execute(
        "INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
        (user_id, email, hash_password(password), now_iso()),
    )
    create_starter_categories(conn, user_id)
    user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return {"access_token": make_token(user_id), "user": public_user(user)}


@router.post("/login")
def login(payload: Any = Body(None), conn=Depends(get_db)):
    data = as_object(payload)
    email = data.get("email")
    password = data.get("password")
    invalid = ApiError(401, "invalid_credentials", "Invalid email or password")
    if not isinstance(email, str) or not isinstance(password, str):
        raise invalid
    user = conn.execute("SELECT * FROM users WHERE email = ?", (email.strip().lower(),)).fetchone()
    if user is None or not check_password(password, user["password_hash"]):
        raise invalid
    return {"access_token": make_token(user["id"]), "user": public_user(user)}


@router.get("/me")
def me(user=Depends(current_user)):
    return public_user(user)
