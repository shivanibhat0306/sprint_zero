"""Category groups (read-only) and categories (create, rename, delete)."""
from typing import Any

from fastapi import APIRouter, Body, Depends, Response

from auth import current_user
from db import get_db, new_id
from errors import ApiError, as_object, bad_request, clean_text, not_found

router = APIRouter(prefix="/categories")

INCOME_LOCKED = "The Income category cannot be changed"


def category_out(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "group_id": row["group_id"],
        "is_income": bool(row["is_income"]),
        "sort_order": row["sort_order"],
    }


def find_category(conn, user_id, category_id):
    row = conn.execute(
        "SELECT * FROM categories WHERE id = ? AND user_id = ?", (category_id, user_id)
    ).fetchone()
    if row is None:
        raise not_found("Category not found")
    return row


@router.get("")
def list_categories(user=Depends(current_user), conn=Depends(get_db)):
    # Income group always last, then by sort_order.
    groups = conn.execute(
        "SELECT * FROM category_groups WHERE user_id = ? ORDER BY is_income ASC, sort_order ASC, rowid ASC",
        (user["id"],),
    ).fetchall()
    cats = conn.execute(
        "SELECT * FROM categories WHERE user_id = ? ORDER BY sort_order ASC, rowid ASC", (user["id"],)
    ).fetchall()
    return [
        {
            "id": g["id"],
            "name": g["name"],
            "is_income": bool(g["is_income"]),
            "sort_order": g["sort_order"],
            "categories": [category_out(c) for c in cats if c["group_id"] == g["id"]],
        }
        for g in groups
    ]


@router.post("", status_code=201)
def create_category(payload: Any = Body(None), user=Depends(current_user), conn=Depends(get_db)):
    data = as_object(payload)
    name = clean_text(data.get("name"))
    if not name:
        raise bad_request("Name is required")
    group = conn.execute(
        "SELECT * FROM category_groups WHERE id = ? AND user_id = ?", (data.get("group_id"), user["id"])
    ).fetchone()
    if group is None:
        raise not_found("Category group not found")
    if group["is_income"]:
        raise bad_request("Cannot add categories to the Income group")

    next_order = conn.execute(
        "SELECT COALESCE(MAX(sort_order), 0) + 1 FROM categories WHERE group_id = ?", (group["id"],)
    ).fetchone()[0]
    category_id = new_id()
    conn.execute(
        "INSERT INTO categories (id, user_id, group_id, name, is_income, sort_order) VALUES (?, ?, ?, ?, 0, ?)",
        (category_id, user["id"], group["id"], name, next_order),
    )
    return category_out(find_category(conn, user["id"], category_id))


@router.put("/{category_id}")
def rename_category(category_id: str, payload: Any = Body(None), user=Depends(current_user), conn=Depends(get_db)):
    category = find_category(conn, user["id"], category_id)
    if category["is_income"]:
        raise bad_request(INCOME_LOCKED)
    data = as_object(payload)
    name = clean_text(data.get("name"))
    if not name:
        raise bad_request("Name is required")
    conn.execute("UPDATE categories SET name = ? WHERE id = ?", (name, category_id))
    return category_out(find_category(conn, user["id"], category_id))


@router.delete("/{category_id}", status_code=204)
def delete_category(category_id: str, user=Depends(current_user), conn=Depends(get_db)):
    category = find_category(conn, user["id"], category_id)
    if category["is_income"]:
        raise bad_request(INCOME_LOCKED)
    if conn.execute("SELECT 1 FROM transactions WHERE category_id = ? LIMIT 1", (category_id,)).fetchone():
        raise ApiError(409, "category_has_transactions", "Category has transactions and cannot be deleted")
    conn.execute("DELETE FROM budget_amounts WHERE category_id = ?", (category_id,))
    conn.execute("DELETE FROM categories WHERE id = ?", (category_id,))
    return Response(status_code=204)
