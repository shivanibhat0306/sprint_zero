"""SQLite connection, schema, and small shared helpers.

The database is one file, server/data.db by default. Set DB_PATH to override.
"""
import os
import sqlite3
import uuid
from datetime import datetime, timezone

DB_PATH = os.environ.get("DB_PATH", os.path.join(os.path.dirname(os.path.abspath(__file__)), "data.db"))

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    starting_balance INTEGER NOT NULL DEFAULT 0,
    starting_date TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS category_groups (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    is_income INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    group_id TEXT NOT NULL,
    name TEXT NOT NULL,
    is_income INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    account_id TEXT NOT NULL,
    category_id TEXT NOT NULL,
    date TEXT NOT NULL,
    payee TEXT NOT NULL,
    amount INTEGER NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS budget_amounts (
    user_id TEXT NOT NULL,
    category_id TEXT NOT NULL,
    month TEXT NOT NULL,
    amount INTEGER NOT NULL,
    PRIMARY KEY (category_id, month)
);
"""

# Starter groups and categories created for every new user (see the contract).
STARTER_GROUPS = [
    ("Bills", False, ["Rent", "Utilities", "Phone & internet"]),
    ("Everyday", False, ["Groceries", "Dining out", "Transportation", "Entertainment"]),
    ("Savings goals", False, ["Emergency fund", "Vacation"]),
    ("Income", True, ["Income"]),
]


def connect():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = connect()
    conn.executescript(SCHEMA)
    conn.commit()
    conn.close()


def get_db():
    """FastAPI dependency: one connection per request, committed at the end."""
    conn = connect()
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def new_id():
    return str(uuid.uuid4())


def now_iso():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def create_starter_categories(conn, user_id):
    for g_order, (g_name, g_income, cat_names) in enumerate(STARTER_GROUPS, start=1):
        group_id = new_id()
        conn.execute(
            "INSERT INTO category_groups (id, user_id, name, is_income, sort_order) VALUES (?, ?, ?, ?, ?)",
            (group_id, user_id, g_name, int(g_income), g_order),
        )
        for c_order, c_name in enumerate(cat_names, start=1):
            conn.execute(
                "INSERT INTO categories (id, user_id, group_id, name, is_income, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
                (new_id(), user_id, group_id, c_name, int(g_income), c_order),
            )
