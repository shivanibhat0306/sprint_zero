# How to run Mini Actual

Mini Actual is an envelope-budgeting web app built with Sprint Zero, using Actual Budget as the reference. The specs that produced it are in `docs/`.

## What you need

- Python 3.11 or newer
- Node.js 18 or newer

No accounts, keys or `.env` file are needed. Data is stored in a local SQLite file.

## Start it (one command)

**Windows (PowerShell), from the repo folder:**

```
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

**macOS / Linux, from the repo folder:**

```
chmod +x start.sh && ./start.sh
```

The script installs everything on the first run, loads demo data, then starts both halves of the app: the backend (FastAPI) on http://localhost:8000 and the frontend (React + Vite) on http://localhost:5173. Then open http://localhost:5173.

On Windows the backend opens in its own window. Keep that window open while you use the app. Closing it stops the backend, and the app will say "Could not reach the server".

## Log in

Demo user, with accounts, budgets and transactions already filled in:

- Email: `priya.raman@example.com`
- Password: `envelopes2026`

Or click **Sign up** to start fresh with your own account.

## Try the core loop

1. Add an account (for example "Checking", $3,000). It appears in **To Budget**.
2. On the budget page, set a monthly amount for a category (for example Groceries, $400).
3. Add a transaction against that category (for example Trader Joe's, $86.40).
4. Back on the budget page, the category shows budgeted, spent and available.

## Stop it

Press Ctrl+C in the terminal running the frontend. On Windows, also close the backend window.

## If something goes wrong

- **"Could not reach the server. Is the backend running?"** The backend isn't running. Run the start script again, or keep the backend window open.
- **`python` not found on Windows:** install Python 3.11+ from python.org and tick "Add python.exe to PATH".
- **Port already in use:** an earlier copy is still running. Close its windows, or restart your computer, then run the script again.
