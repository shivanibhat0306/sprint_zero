"""Transactions: list per account, get, create, edit, delete."""
from typing import Any

from fastapi import APIRouter, Body, Depends, Response

from auth import current_user
from db import get_db, new_id, now_iso
from errors import as_object, bad_request, clean_text, is_cents, is_date, not_found
from routes.accounts import find_account

router = APIRouter()

TXN_SQL = """
SELECT t.*, c.name AS category_name
FROM transactions t JOIN categories c ON c.id = t.category_id
"""


def txn_out(row):
    return {
        "id": row["id"],
        "account_id": row["account_id"],
        "date": row["date"],
        "payee": row["payee"],
        "category_id": row["category_id"],
        "category_name": row["category_name"],
        "amount": row["amount"],
        "notes": row["notes"],
        "created_at": row["created_at"],
    }


def find_txn(conn, user_id, txn_id):
    row = conn.execute(TXN_SQL + " WHERE t.id = ? AND t.user_id = ?", (txn_id, user_id)).fetchone()
    if row is None:
        raise not_found("Transaction not found")
    return row


def validate(conn, user_id, payload):
    """Check a POST/PUT body. Returns the clean fields as a dict."""
    data = as_object(payload)
    payee = clean_text(data.get("payee"))
    if not payee:
        raise bad_request("Payee is required")
    amount = data.get("amount")
    if not is_cents(amount) or amount == 0:
        raise bad_request("Amount is required")
    category_id = data.get("category_id")
    if not isinstance(category_id, str) or not category_id.strip():
        raise bad_request("Category is required")
    if not is_date(data.get("date")):
        raise bad_request("Date must be YYYY-MM-DD")
    account_id = data.get("account_id")
    find_account(conn, user_id, account_id if isinstance(account_id, str) else "")
    if conn.execute("SELECT 1 FROM categories WHERE id = ? AND user_id = ?", (category_id, user_id)).fetchone() is None:
        raise not_found("Category not found")
    notes = data.get("notes")
    return {
        "account_id": account_id,
        "date": data["date"],
        "payee": payee,
        "category_id": category_id,
        "amount": amount,
        "notes": notes if isinstance(notes, str) else "",
    }


@router.get("/accounts/{account_id}/transactions")
def list_transactions(account_id: str, user=Depends(current_user), conn=Depends(get_db)):
    find_account(conn, user["id"], account_id)
    rows = conn.execute(
        TXN_SQL + " WHERE t.account_id = ? AND t.user_id = ? ORDER BY t.date DESC, t.created_at DESC, t.rowid DESC",
        (account_id, user["id"]),
    ).fetchall()
    return [txn_out(r) for r in rows]


@router.get("/transactions/{txn_id}")
def get_transaction(txn_id: str, user=Depends(current_user), conn=Depends(get_db)):
    return txn_out(find_txn(conn, user["id"], txn_id))


@router.post("/transactions", status_code=201)
def create_transaction(payload: Any = Body(None), user=Depends(current_user), conn=Depends(get_db)):
    f = validate(conn, user["id"], payload)
    txn_id = new_id()
    conn.execute(
        "INSERT INTO transactions (id, user_id, account_id, category_id, date, payee, amount, notes, created_at)"
        " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (txn_id, user["id"], f["account_id"], f["category_id"], f["date"], f["payee"], f["amount"], f["notes"], now_iso()),
    )
    return txn_out(find_txn(conn, user["id"], txn_id))


@router.put("/transactions/{txn_id}")
def update_transaction(txn_id: str, payload: Any = Body(None), user=Depends(current_user), conn=Depends(get_db)):
    find_txn(conn, user["id"], txn_id)
    f = validate(conn, user["id"], payload)
    conn.execute(
        "UPDATE transactions SET account_id = ?, category_id = ?, date = ?, payee = ?, amount = ?, notes = ? WHERE id = ?",
        (f["account_id"], f["category_id"], f["date"], f["payee"], f["amount"], f["notes"], txn_id),
    )
    return txn_out(find_txn(conn, user["id"], txn_id))


@router.delete("/transactions/{txn_id}", status_code=204)
def delete_transaction(txn_id: str, user=Depends(current_user), conn=Depends(get_db)):
    find_txn(conn, user["id"], txn_id)
    conn.execute("DELETE FROM transactions WHERE id = ?", (txn_id,))
    return Response(status_code=204)
