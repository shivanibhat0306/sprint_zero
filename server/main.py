"""Mini Actual API. Run with: uvicorn main:app --port 8000"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import auth
from db import init_db
from errors import register_error_handlers
from routes import accounts, budget, categories, transactions

init_db()  # create tables if they don't exist yet

app = FastAPI(title="Mini Actual")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

register_error_handlers(app)


@app.get("/")
def health():
    return {"status": "ok", "app": "Mini Actual"}


app.include_router(auth.router)
app.include_router(accounts.router)
app.include_router(categories.router)
app.include_router(transactions.router)
app.include_router(budget.router)
