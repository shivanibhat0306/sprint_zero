# API contract

_Sprint Zero build. Stack: python-react (FastAPI + React/Vite). Data layer: local (SQLite + self-issued JWT). Level: MVP._

## Auth

The backend exposes `POST /auth/signup` and `POST /auth/login`, which return `{ access_token, user }`, and `GET /auth/me`, which returns the current user. The tokens are JWTs signed by the backend with HS256, using the secret from the `JWT_SECRET` environment variable. If that variable is not set, the secret defaults to `"sprint-zero-dev-secret"`. Tokens expire after 7 days. Passwords are hashed with bcrypt and never returned.

The client stores `access_token` in `localStorage` and sends it as `Authorization: Bearer <token>` on every protected call. Logging out happens on the client only: it deletes the stored token. There is no logout endpoint.

Missing, invalid, or expired tokens return `401 Unauthorized` with `{ "error": "unauthorized", "message": "Authentication required." }`. Every entity is scoped to the authenticated user by `user_id`. List endpoints return only the current user's records, and every get, update, and delete checks ownership first. A record owned by another user is treated as not existing and returns `404`.

## Base URL

`http://localhost:8000` (python-react backend). The frontend runs on `http://localhost:5173`, and the backend allows that origin via CORS.

## Entities

- `User`: someone who signed up with email and password.
- `Account`: a place money lives (checking, savings, credit card), with a starting balance. Its balance is derived from the starting balance plus its transactions.
- `CategoryGroup`: a named group of categories (Bills, Everyday, Savings goals, Income). Exactly one group per user has `is_income: true`.
- `Category`: a budget envelope inside a group. The single category in the Income group is named "Income" and has `is_income: true`.
- `Transaction`: money in or out of one account, assigned to exactly one category.
- `BudgetAmount`: the amount budgeted for one category in one month. It is read and written through the `/budget` endpoints.

## Money and the budget math

All money is an **integer number of cents**. Transaction `amount` is signed: negative is an outflow (spending), positive is an inflow. Account `starting_balance` is signed too. The frontend converts dollars to cents on input and cents to dollars for display.

For a month `M` (formatted `YYYY-MM`) and a non-income category `c`, the backend computes:

- `budgeted(c, M)` = the BudgetAmount for (c, M), or `0` if none is set.
- `spent(c, M)` = minus the sum of `amount` for transactions in `c` dated within month `M`. Outflows make this positive. For example, an `-8640` grocery transaction gives `spent = 8640`.
- `available(c, M)` = the sum of `budgeted(c, m)` over all months `m <= M`, plus the sum of `amount` for all transactions in `c` dated on or before the last day of `M`. Leftover money and overspending both carry forward.
- `to_budget(M)` = (the sum of `starting_balance` for accounts with `starting_date` on or before the last day of `M`) + (the sum of `amount` for transactions in the Income category dated on or before the last day of `M`) − (the sum of all BudgetAmounts for non-income categories in months `<= M`).

Group totals and the overall `totals` are plain sums of their categories' `budgeted`, `spent`, and `available`. These figures are computed on every request and never stored.

## Endpoints

### GET /

**Purpose:** Health check, used by the launcher to confirm the server is up.
**Auth:** public
**Request body:** none
**Response:** `200`
```json
{ "status": "ok", "app": "Mini Actual" }
```
**Notes:** none.

---

### POST /auth/signup

**Purpose:** Create a user, create their starter categories, and return a session.
**Auth:** public
**Request body:**
```json
{ "email": "priya.raman@example.com", "password": "envelopes2026" }
```
**Response:** `201`
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3YzFlLi4uIn0.k3Xw...",
  "user": { "id": "7c1e2f04-9b3a-4d6e-a1f2-5c8d9e0b7a61", "email": "priya.raman@example.com", "created_at": "2026-11-28T14:05:00Z" }
}
```
**Error responses:**
- `400 { "error": "validation_error", "message": "Email is required." }`
- `400 { "error": "validation_error", "message": "Password must be at least 8 characters" }`
- `409 { "error": "email_taken", "message": "Email already in use" }`
**Notes:** The email is trimmed and lowercased before it is stored and compared. On success the backend creates these starter groups and categories for the user, in this sort order:
1. **Bills**: Rent, Utilities, Phone & internet
2. **Everyday**: Groceries, Dining out, Transportation, Entertainment
3. **Savings goals**: Emergency fund, Vacation
4. **Income** (`is_income: true`): Income (`is_income: true`)

---

### POST /auth/login

**Purpose:** Log in with email and password.
**Auth:** public
**Request body:**
```json
{ "email": "priya.raman@example.com", "password": "envelopes2026" }
```
**Response:** `200`, with the same shape as signup:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3YzFlLi4uIn0.k3Xw...",
  "user": { "id": "7c1e2f04-9b3a-4d6e-a1f2-5c8d9e0b7a61", "email": "priya.raman@example.com", "created_at": "2026-11-28T14:05:00Z" }
}
```
**Error responses:**
- `401 { "error": "invalid_credentials", "message": "Invalid email or password" }`
**Notes:** An unknown email and a wrong password return the same error.

---

### GET /auth/me

**Purpose:** Return the current user. The frontend uses it to restore the session on page load.
**Auth:** required
**Request body:** none
**Response:** `200`
```json
{ "id": "7c1e2f04-9b3a-4d6e-a1f2-5c8d9e0b7a61", "email": "priya.raman@example.com", "created_at": "2026-11-28T14:05:00Z" }
```
**Error responses:** `401 unauthorized`
**Notes:** none.

---

### GET /accounts

**Purpose:** List the current user's accounts with their current balances.
**Auth:** required
**Request body:** none
**Response:** `200`
```json
[
  {
    "id": "a3f9c2d1-6b7e-4f80-9a1b-2c3d4e5f6a70",
    "name": "Chase Checking",
    "starting_balance": 320000,
    "starting_date": "2026-11-01",
    "balance": 311360,
    "created_at": "2026-11-01T09:12:00Z"
  },
  {
    "id": "b8e2d4f6-1a3c-4e5b-8d7f-9a0b1c2d3e4f",
    "name": "Ally Savings",
    "starting_balance": 1250000,
    "starting_date": "2026-11-01",
    "balance": 1250000,
    "created_at": "2026-11-01T09:14:00Z"
  }
]
```
**Error responses:** `401 unauthorized`
**Notes:** Accounts are sorted by `created_at` ascending. `balance` = `starting_balance` + the sum of all the account's transaction amounts. An empty list returns `[]`.

---

### GET /accounts/{id}

**Purpose:** Get one account with its balance.
**Auth:** required
**Request body:** none
**Response:** `200`, an object with the same shape as one item from `GET /accounts`.
**Error responses:** `401 unauthorized`; `404 { "error": "not_found", "message": "Account not found" }`
**Notes:** Returns `404` if the account belongs to another user.

---

### POST /accounts

**Purpose:** Create an account.
**Auth:** required
**Request body:**
```json
{ "name": "Chase Checking", "starting_balance": 320000, "starting_date": "2026-11-01" }
```
**Response:** `201`
```json
{
  "id": "a3f9c2d1-6b7e-4f80-9a1b-2c3d4e5f6a70",
  "name": "Chase Checking",
  "starting_balance": 320000,
  "starting_date": "2026-11-01",
  "balance": 320000,
  "created_at": "2026-11-28T14:07:00Z"
}
```
**Error responses:** `400 { "error": "validation_error", "message": "Name is required" }`; `400 validation_error` if `starting_balance` is not an integer; `401 unauthorized`
**Notes:** `name` is trimmed and must not be empty. `starting_balance` is an integer number of cents and may be zero or negative; it defaults to `0`. `starting_date` is optional (`YYYY-MM-DD`) and defaults to today's date on the server. The starting balance counts toward To Budget from the month of `starting_date`. Updating and deleting accounts is ruled out for this MVP (see `docs/decisions.md`), so there are no `PUT` or `DELETE` account endpoints.

---

### GET /categories

**Purpose:** List the user's category groups with their categories nested inside. It feeds the transaction category dropdown.
**Auth:** required
**Request body:** none
**Response:** `200`
```json
[
  {
    "id": "c1a2b3c4-0001-4a00-8000-000000000001",
    "name": "Bills",
    "is_income": false,
    "sort_order": 1,
    "categories": [
      { "id": "d1a2b3c4-0001-4a00-8000-000000000011", "name": "Rent", "group_id": "c1a2b3c4-0001-4a00-8000-000000000001", "is_income": false, "sort_order": 1 },
      { "id": "d1a2b3c4-0001-4a00-8000-000000000012", "name": "Utilities", "group_id": "c1a2b3c4-0001-4a00-8000-000000000001", "is_income": false, "sort_order": 2 }
    ]
  },
  {
    "id": "c1a2b3c4-0001-4a00-8000-000000000004",
    "name": "Income",
    "is_income": true,
    "sort_order": 4,
    "categories": [
      { "id": "d1a2b3c4-0001-4a00-8000-000000000041", "name": "Income", "group_id": "c1a2b3c4-0001-4a00-8000-000000000004", "is_income": true, "sort_order": 1 }
    ]
  }
]
```
**Error responses:** `401 unauthorized`
**Notes:** Groups are sorted by `sort_order`, and categories within each group by `sort_order`. The Income group is always included and is always last. Creating, renaming, and deleting groups is out of scope for this MVP, and categories are managed with the endpoints below.

---

### POST /categories

**Purpose:** Add a category to a non-income group.
**Auth:** required
**Request body:**
```json
{ "group_id": "c1a2b3c4-0001-4a00-8000-000000000002", "name": "Pets" }
```
**Response:** `201`
```json
{ "id": "d9f8e7c6-5b4a-4321-8fed-cba987654321", "name": "Pets", "group_id": "c1a2b3c4-0001-4a00-8000-000000000002", "is_income": false, "sort_order": 5 }
```
**Error responses:** `400 { "error": "validation_error", "message": "Name is required" }`; `400 { "error": "validation_error", "message": "Cannot add categories to the Income group" }`; `401 unauthorized`; `404 { "error": "not_found", "message": "Category group not found" }`
**Notes:** The new category is placed last in its group.

---

### PUT /categories/{id}

**Purpose:** Rename a category.
**Auth:** required
**Request body:**
```json
{ "name": "Dining & takeout" }
```
**Response:** `200`, the updated category with the same shape as `POST /categories`.
**Error responses:** `400 { "error": "validation_error", "message": "Name is required" }`; `400 { "error": "validation_error", "message": "The Income category cannot be changed" }`; `401 unauthorized`; `404 { "error": "not_found", "message": "Category not found" }`
**Notes:** Only `name` can be changed.

---

### DELETE /categories/{id}

**Purpose:** Delete a category that has no transactions.
**Auth:** required
**Request body:** none
**Response:** `204`, with no body.
**Error responses:** `400 { "error": "validation_error", "message": "The Income category cannot be changed" }`; `401 unauthorized`; `404 { "error": "not_found", "message": "Category not found" }`; `409 { "error": "category_has_transactions", "message": "Category has transactions and cannot be deleted" }`
**Notes:** Deleting a category also deletes its BudgetAmounts.

---

### GET /accounts/{id}/transactions

**Purpose:** List one account's transactions, newest first.
**Auth:** required
**Request body:** none
**Response:** `200`
```json
[
  {
    "id": "e5d4c3b2-a190-4f8e-9d7c-6b5a49382716",
    "account_id": "a3f9c2d1-6b7e-4f80-9a1b-2c3d4e5f6a70",
    "date": "2026-11-22",
    "payee": "Whole Foods",
    "category_id": "d1a2b3c4-0001-4a00-8000-000000000021",
    "category_name": "Groceries",
    "amount": -8640,
    "notes": "Weekly shop",
    "created_at": "2026-11-22T18:40:00Z"
  },
  {
    "id": "f6e5d4c3-b2a1-4098-8e7d-6c5b4a392817",
    "account_id": "a3f9c2d1-6b7e-4f80-9a1b-2c3d4e5f6a70",
    "date": "2026-11-15",
    "payee": "Acme Corp Payroll",
    "category_id": "d1a2b3c4-0001-4a00-8000-000000000041",
    "category_name": "Income",
    "amount": 250000,
    "notes": "",
    "created_at": "2026-11-15T08:00:00Z"
  }
]
```
**Error responses:** `401 unauthorized`; `404 { "error": "not_found", "message": "Account not found" }`
**Notes:** Sorted by `date` descending, then `created_at` descending. An empty list returns `[]`.

---

### GET /transactions/{id}

**Purpose:** Get one transaction.
**Auth:** required
**Request body:** none
**Response:** `200`, an object with the same shape as one item from `GET /accounts/{id}/transactions`.
**Error responses:** `401 unauthorized`; `404 { "error": "not_found", "message": "Transaction not found" }`
**Notes:** none.

---

### POST /transactions

**Purpose:** Record a transaction.
**Auth:** required
**Request body:**
```json
{
  "account_id": "a3f9c2d1-6b7e-4f80-9a1b-2c3d4e5f6a70",
  "date": "2026-11-22",
  "payee": "Whole Foods",
  "category_id": "d1a2b3c4-0001-4a00-8000-000000000021",
  "amount": -8640,
  "notes": "Weekly shop"
}
```
**Response:** `201`, the created transaction with the same shape as a list item, including `category_name`.
**Error responses:**
- `400 { "error": "validation_error", "message": "Payee is required" }`
- `400 { "error": "validation_error", "message": "Amount is required" }` (returned when the amount is missing, zero, or not an integer)
- `400 { "error": "validation_error", "message": "Category is required" }`
- `400 { "error": "validation_error", "message": "Date must be YYYY-MM-DD" }`
- `401 unauthorized`
- `404 { "error": "not_found", "message": "Account not found" }` or `{ "error": "not_found", "message": "Category not found" }`
**Notes:** `amount` is an integer number of cents, negative for outflow and positive for inflow. `notes` is optional and defaults to `""`. `payee` is trimmed. The account and category must both belong to the current user.

---

### PUT /transactions/{id}

**Purpose:** Edit a transaction.
**Auth:** required
**Request body:** the same fields as POST, all required except `notes`. `account_id` may change to another of the user's accounts.
```json
{
  "account_id": "a3f9c2d1-6b7e-4f80-9a1b-2c3d4e5f6a70",
  "date": "2026-11-22",
  "payee": "Whole Foods",
  "category_id": "d1a2b3c4-0001-4a00-8000-000000000021",
  "amount": -9000,
  "notes": "Weekly shop"
}
```
**Response:** `200`, the updated transaction with the same shape as a list item.
**Error responses:** the same validation errors as POST; `401 unauthorized`; `404 { "error": "not_found", "message": "Transaction not found" }`
**Notes:** none.

---

### DELETE /transactions/{id}

**Purpose:** Delete a transaction.
**Auth:** required
**Request body:** none
**Response:** `204`, with no body.
**Error responses:** `401 unauthorized`; `404 { "error": "not_found", "message": "Transaction not found" }`
**Notes:** none.

---

### GET /budget/{month}

**Purpose:** Get the full monthly budget view for month `YYYY-MM`.
**Auth:** required
**Request body:** none
**Response:** `200`
```json
{
  "month": "2026-11",
  "to_budget": 170000,
  "totals": { "budgeted": 400000, "spent": 8640, "available": 391360 },
  "groups": [
    {
      "id": "c1a2b3c4-0001-4a00-8000-000000000001",
      "name": "Bills",
      "budgeted": 160000,
      "spent": 0,
      "available": 160000,
      "categories": [
        { "id": "d1a2b3c4-0001-4a00-8000-000000000011", "name": "Rent", "budgeted": 140000, "spent": 0, "available": 140000 },
        { "id": "d1a2b3c4-0001-4a00-8000-000000000012", "name": "Utilities", "budgeted": 12000, "spent": 0, "available": 12000 },
        { "id": "d1a2b3c4-0001-4a00-8000-000000000013", "name": "Phone & internet", "budgeted": 8000, "spent": 0, "available": 8000 }
      ]
    },
    {
      "id": "c1a2b3c4-0001-4a00-8000-000000000002",
      "name": "Everyday",
      "budgeted": 240000,
      "spent": 8640,
      "available": 231360,
      "categories": [
        { "id": "d1a2b3c4-0001-4a00-8000-000000000021", "name": "Groceries", "budgeted": 40000, "spent": 8640, "available": 31360 }
      ]
    }
  ]
}
```
**Error responses:** `400 { "error": "validation_error", "message": "Month must be YYYY-MM" }`; `401 unauthorized`
**Notes:** Figures follow "Money and the budget math" above. The Income group and category are **not** included in `groups`; they only feed `to_budget`. Every non-income group and category appears even if all its figures are `0`. Groups and categories are sorted by `sort_order`. Any valid month works, past or future.

---

### PUT /budget/{month}/categories/{category_id}

**Purpose:** Set the amount budgeted for one category in one month.
**Auth:** required
**Request body:**
```json
{ "budgeted": 40000 }
```
**Response:** `200`, with that category's recomputed figures and the month's new `to_budget`:
```json
{
  "month": "2026-11",
  "category_id": "d1a2b3c4-0001-4a00-8000-000000000021",
  "budgeted": 40000,
  "spent": 8640,
  "available": 31360,
  "to_budget": 170000
}
```
**Error responses:** `400 { "error": "validation_error", "message": "Budgeted must be a whole number of cents" }`; `400 { "error": "validation_error", "message": "Month must be YYYY-MM" }`; `400 { "error": "validation_error", "message": "Cannot budget to the Income category" }`; `401 unauthorized`; `404 { "error": "not_found", "message": "Category not found" }`
**Notes:** This is an upsert of the (category, month) row. Setting `0` is allowed and equivalent to clearing the amount. Negative values are rejected with the validation error above. The frontend should refetch `GET /budget/{month}` afterwards to refresh the group totals.

## Conventions

- All request and response bodies are JSON.
- Timestamps (`created_at`) are ISO 8601 UTC strings (for example `"2026-11-28T14:05:00Z"`). Calendar dates (`date`, `starting_date`) are `"YYYY-MM-DD"`, and months are `"YYYY-MM"`.
- IDs are UUID v4 strings.
- Money is always an integer number of cents.
- The backend never returns `user_id` or `password_hash` in response bodies.
- `POST` returns `201 Created` with the created resource.
- `PUT` returns `200 OK` with the updated resource.
- `DELETE` returns `204 No Content`.
- Error responses use the shape `{ "error": "short_code", "message": "Human readable." }`. The frontend displays `message` to the user as-is, so the messages above are user-facing copy. FastAPI's default validation errors (422) must be converted into this shape with status `400` and `error: "validation_error"`.
- List endpoints return a bare JSON array.

## What agents must NOT do

- Do not add or remove endpoints without updating this file first.
- Do not change response shapes. The frontend and backend engineers build against this document in parallel, and shape drift breaks the build.
- Do not skip JWT verification on protected routes.
- Do not store or send money as floats.
