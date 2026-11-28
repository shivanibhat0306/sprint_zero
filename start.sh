#!/usr/bin/env bash
# Mini Actual - start the whole app on macOS / Linux with one command:  ./start.sh
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "1/4 Setting up the Python backend..."
cd "$ROOT/server"
[ -d .venv ] || python3 -m venv .venv
.venv/bin/python -m pip install --quiet -r requirements.txt

echo "2/4 Loading demo data..."
.venv/bin/python seed.py

echo "3/4 Starting the backend on http://localhost:8000 ..."
.venv/bin/python -m uvicorn main:app --port 8000 &
BACKEND_PID=$!
trap 'kill $BACKEND_PID 2>/dev/null' EXIT

echo "4/4 Starting the frontend on http://localhost:5173 ..."
cd "$ROOT/client"
[ -d node_modules ] || npm install
npm run dev
