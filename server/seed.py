"""Seed the SQLite database with one demo user and realistic data.

Safe to run repeatedly: it deletes the demo user's data and recreates it.
Budget amounts and transactions land in the current month and the previous one.
Run with: python seed.py
"""
from datetime import date

from auth import hash_password
from db import connect, create_starter_categories, init_db, new_id

DEMO_EMAIL = "priya.raman@example.com"
DEMO_PASSWORD = "envelopes2026"

# Monthly budget per category, in cents.
BUDGET = {
    "Rent": 140000, "Utilities": 12000, "Phone & internet": 8000,
    "Groceries": 40000, "Dining out": 15000, "Transportation": 10000, "Entertainment": 6000,
    "Emergency fund": 50000, "Vacation": 25000,
}

# (day, account, payee, category, amount in cents, notes) — repeated each month.
MONTHLY_TRANSACTIONS = [
    (1, "Chase Checking", "Parkview Apartments", "Rent", -140000, "Monthly rent"),
    (1, "Chase Checking", "Acme Corp Payroll", "Income", 250000, ""),
    (4, "Chase Checking", "Whole Foods", "Groceries", -8640, "Weekly shop"),
    (6, "Capital One Venture", "Shell", "Transportation", -4215, ""),
    (8, "Chase Checking", "PG&E", "Utilities", -9873, "Gas and electric"),
    (10, "Capital One Venture", "Blue Bottle Coffee", "Dining out", -1450, ""),
    (11, "Chase Checking", "Trader Joe's", "Groceries", -6325, ""),
    (12, "Chase Checking", "Comcast Xfinity", "Phone & internet", -7999, ""),
    (14, "Capital One Venture", "AMC Theatres", "Entertainment", -3200, "Movie night"),
    (15, "Chase Checking", "Acme Corp Payroll", "Income", 250000, ""),
    (17, "Capital One Venture", "Chipotle", "Dining out", -2380, ""),
    (19, "Chase Checking", "Safeway", "Groceries", -11204, ""),
    (22, "Capital One Venture", "Uber", "Transportation", -2875, "Airport ride"),
    (24, "Capital One Venture", "Spotify", "Entertainment", -1199, ""),
    (26, "Chase Checking", "Whole Foods", "Groceries", -9415, ""),
]


def month_start(d):
    return d.replace(day=1)


def previous_month(d):
    first = month_start(d)
    return (first.replace(year=first.year - 1, month=12) if first.month == 1
            else first.replace(month=first.month - 1))


def wipe_demo_user(conn):
    row = conn.execute("SELECT id FROM users WHERE email = ?", (DEMO_EMAIL,)).fetchone()
    if row is None:
        return
    for table in ("transactions", "budget_amounts", "categories", "category_groups", "accounts"):
        conn.execute(f"DELETE FROM {table} WHERE user_id = ?", (row["id"],))
    conn.execute("DELETE FROM users WHERE id = ?", (row["id"],))


def seed():
    init_db()
    conn = connect()
    wipe_demo_user(conn)

    today = date.today()
    this_month = month_start(today)
    last_month = previous_month(today)

    user_id = new_id()
    conn.execute(
        "INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
        (user_id, DEMO_EMAIL, hash_password(DEMO_PASSWORD), f"{last_month.isoformat()}T09:00:00Z"),
    )
    create_starter_categories(conn, user_id)
    categories = {r["name"]: r["id"] for r in conn.execute(
        "SELECT id, name FROM categories WHERE user_id = ?", (user_id,))}

    accounts = {}
    for minute, (name, balance) in enumerate([
        ("Chase Checking", 320000), ("Ally Savings", 1250000), ("Capital One Venture", -45000),
    ]):
        accounts[name] = new_id()
        conn.execute(
            "INSERT INTO accounts (id, user_id, name, starting_balance, starting_date, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (accounts[name], user_id, name, balance, last_month.isoformat(),
             f"{last_month.isoformat()}T09:{10 + minute:02d}:00Z"),
        )

    for month in (last_month, this_month):
        key = month.strftime("%Y-%m")
        for cat_name, amount in BUDGET.items():
            conn.execute(
                "INSERT INTO budget_amounts (user_id, category_id, month, amount) VALUES (?, ?, ?, ?)",
                (user_id, categories[cat_name], key, amount),
            )
        for i, (day, account, payee, cat_name, amount, notes) in enumerate(MONTHLY_TRANSACTIONS):
            if month == this_month and day > today.day:
                continue  # don't create transactions in the future
            txn_date = month.replace(day=day).isoformat()
            conn.execute(
                "INSERT INTO transactions (id, user_id, account_id, category_id, date, payee, amount, notes, created_at)"
                " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (new_id(), user_id, accounts[account], categories[cat_name], txn_date, payee, amount, notes,
                 f"{txn_date}T{8 + i % 12:02d}:00:00Z"),
            )

    conn.commit()
    conn.close()
    print("Seeded Mini Actual demo data.")
    print(f"  Email:    {DEMO_EMAIL}")
    print(f"  Password: {DEMO_PASSWORD}")


if __name__ == "__main__":
    seed()
