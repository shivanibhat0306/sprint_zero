"""Monthly budget view and setting budgeted amounts.

The math follows "Money and the budget math" in docs/api-contract.md:
  budgeted(c, M)  = BudgetAmount for (c, M), or 0
  spent(c, M)     = -(sum of c's transactions dated in M)
  available(c, M) = sum of c's budgeted for months <= M + sum of c's transactions dated <= end of M
  to_budget(M)    = starting balances of accounts started <= end of M
                    + Income transactions dated <= end of M
                    - all non-income budgeted amounts for months <= M
Dates are "YYYY-MM-DD" strings, so "<= M-31" compares correctly as text.
"""
from typing import Any

from fastapi import APIRouter, Body, Depends

from auth import current_user
from db import get_db
from errors import as_object, bad_request, check_month, is_cents
from routes.categories import find_category

router = APIRouter(prefix="/budget")


def category_figures(conn, category_id, month):
    end = month + "-31"
    budgeted = conn.execute(
        "SELECT COALESCE(SUM(amount), 0) FROM budget_amounts WHERE category_id = ? AND month = ?",
        (category_id, month),
    ).fetchone()[0]
    spent = -conn.execute(
        "SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE category_id = ? AND substr(date, 1, 7) = ?",
        (category_id, month),
    ).fetchone()[0]
    budgeted_to_date = conn.execute(
        "SELECT COALESCE(SUM(amount), 0) FROM budget_amounts WHERE category_id = ? AND month <= ?",
        (category_id, month),
    ).fetchone()[0]
    activity_to_date = conn.execute(
        "SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE category_id = ? AND date <= ?",
        (category_id, end),
    ).fetchone()[0]
    return {"budgeted": budgeted, "spent": spent, "available": budgeted_to_date + activity_to_date}


def to_budget(conn, user_id, month):
    end = month + "-31"
    starting = conn.execute(
        "SELECT COALESCE(SUM(starting_balance), 0) FROM accounts WHERE user_id = ? AND starting_date <= ?",
        (user_id, end),
    ).fetchone()[0]
    income = conn.execute(
        "SELECT COALESCE(SUM(t.amount), 0) FROM transactions t JOIN categories c ON c.id = t.category_id"
        " WHERE t.user_id = ? AND c.is_income = 1 AND t.date <= ?",
        (user_id, end),
    ).fetchone()[0]
    budgeted = conn.execute(
        "SELECT COALESCE(SUM(b.amount), 0) FROM budget_amounts b JOIN categories c ON c.id = b.category_id"
        " WHERE b.user_id = ? AND c.is_income = 0 AND b.month <= ?",
        (user_id, month),
    ).fetchone()[0]
    return starting + income - budgeted


def sum_figures(items):
    return {k: sum(i[k] for i in items) for k in ("budgeted", "spent", "available")}


@router.get("/{month}")
def get_budget(month: str, user=Depends(current_user), conn=Depends(get_db)):
    check_month(month)
    groups = conn.execute(
        "SELECT * FROM category_groups WHERE user_id = ? AND is_income = 0 ORDER BY sort_order ASC, rowid ASC",
        (user["id"],),
    ).fetchall()
    out_groups = []
    for g in groups:
        cats = conn.execute(
            "SELECT * FROM categories WHERE group_id = ? AND is_income = 0 ORDER BY sort_order ASC, rowid ASC",
            (g["id"],),
        ).fetchall()
        out_cats = [{"id": c["id"], "name": c["name"], **category_figures(conn, c["id"], month)} for c in cats]
        out_groups.append({"id": g["id"], "name": g["name"], **sum_figures(out_cats), "categories": out_cats})
    return {
        "month": month,
        "to_budget": to_budget(conn, user["id"], month),
        "totals": sum_figures(out_groups),
        "groups": out_groups,
    }


@router.put("/{month}/categories/{category_id}")
def set_budget(month: str, category_id: str, payload: Any = Body(None), user=Depends(current_user), conn=Depends(get_db)):
    check_month(month)
    data = as_object(payload)
    budgeted = data.get("budgeted")
    if not is_cents(budgeted) or budgeted < 0:
        raise bad_request("Budgeted must be a whole number of cents")
    category = find_category(conn, user["id"], category_id)
    if category["is_income"]:
        raise bad_request("Cannot budget to the Income category")

    conn.execute(
        "INSERT INTO budget_amounts (user_id, category_id, month, amount) VALUES (?, ?, ?, ?)"
        " ON CONFLICT (category_id, month) DO UPDATE SET amount = excluded.amount",
        (user["id"], category_id, month, budgeted),
    )
    return {
        "month": month,
        "category_id": category_id,
        **category_figures(conn, category_id, month),
        "to_budget": to_budget(conn, user["id"], month),
    }
