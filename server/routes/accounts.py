"""Accounts: list, get, create. Balance = starting balance + all its transactions."""
from datetime import date
from typing import Any

from fastapi import APIRouter, Body, Depends

from auth import current_user
from db import get_db, new_id, now_iso
from errors import as_object, bad_request, clean_text, is_cents, is_date, not_found

router = APIRouter(prefix="/accounts")

ACCOUNT_SQL = """
SELECT a.*, a.starting_balance + COALESCE(
    (SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = a.id), 0) AS balance
FROM accounts a
"""


def account_out(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "starting_balance": row["starting_balance"],
        "starting_date": row["starting_date"],
        "balance": row["balance"],
        "created_at": row["created_at"],
    }


def find_account(conn, user_id, account_id):
    row = conn.execute(ACCOUNT_SQL + " WHERE a.id = ? AND a.user_id = ?", (account_id, user_id)).fetchone()
    if row is None:
        raise not_found("Account not found")
    return row


@router.get("")
def list_accounts(user=Depends(current_user), conn=Depends(get_db)):
    rows = conn.execute(
        ACCOUNT_SQL + " WHERE a.user_id = ? ORDER BY a.created_at ASC, a.rowid ASC", (user["id"],)
    ).fetchall()
    return [account_out(r) for r in rows]


@router.get("/{account_id}")
def get_account(account_id: str, user=Depends(current_user), conn=Depends(get_db)):
    return account_out(find_account(conn, user["id"], account_id))


@router.post("", status_code=201)
def create_account(payload: Any = Body(None), user=Depends(current_user), conn=Depends(get_db)):
    data = as_object(payload)
    name = clean_text(data.get("name"))
    if not name:
        raise bad_request("Name is required")

    starting_balance = data.get("starting_balance")
    if starting_balance is None:
        starting_balance = 0
    if not is_cents(starting_balance):
        raise bad_request("Starting balance must be a whole number of cents")

    starting_date = data.get("starting_date")
    if starting_date is None or starting_date == "":
        starting_date = date.today().isoformat()
    if not is_date(starting_date):
        raise bad_request("Starting date must be YYYY-MM-DD")

    account_id = new_id()
    conn.execute(
        "INSERT INTO accounts (id, user_id, name, starting_balance, starting_date, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        (account_id, user["id"], name, starting_balance, starting_date, now_iso()),
    )
    return account_out(find_account(conn, user["id"], account_id))
