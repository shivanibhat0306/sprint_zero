# Mini Actual — backend

A FastAPI (Python) API for Mini Actual, an envelope-budgeting app. It stores everything in one local SQLite file (`server/data.db`) and issues its own login tokens (JWT). **No account, keys, or `.env` file are needed.**

The endpoints follow `docs/api-contract.md` exactly.

## Run it

From the `server/` folder (Python 3.11+):

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # macOS/Linux: .venv/bin/python
.venv/Scripts/python seed.py
.venv/Scripts/python -m uvicorn main:app --port 8000
```

The API is then at `http://localhost:8000`. Visiting `/` returns `{"status": "ok", "app": "Mini Actual"}`.

The seed prints the demo login:

- Email: `priya.raman@example.com`
- Password: `envelopes2026`

The seed can be run again at any time. It rebuilds the demo user with three accounts, budget amounts, and transactions for the current and previous month. Other users are left alone.

## Optional settings

- `JWT_SECRET` — the token signing secret. Defaults to `sprint-zero-dev-secret`.
- `DB_PATH` — where the SQLite file lives. Defaults to `server/data.db`.

## What's inside

- `main.py` — creates the app, CORS (for `localhost:5173`), and error handling.
- `db.py` — the SQLite schema (created automatically on start) and the starter categories.
- `auth.py` — signup, login, `/auth/me`, and the token check used by every protected route.
- `errors.py` — the `{ "error", "message" }` error shape and input checks.
- `routes/` — accounts, categories, transactions, and the monthly budget math.
- `seed.py` — the demo data.

All money is stored and returned as whole cents (for example `-8640` is -$86.40).
