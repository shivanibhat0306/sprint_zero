"""Error shape { "error": code, "message": text } and shared input checks."""
import re
from datetime import datetime

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException


class ApiError(Exception):
    def __init__(self, status, error, message):
        self.status = status
        self.error = error
        self.message = message


def bad_request(message):
    return ApiError(400, "validation_error", message)


def not_found(message):
    return ApiError(404, "not_found", message)


def _json(status, error, message):
    return JSONResponse(status_code=status, content={"error": error, "message": message})


def register_error_handlers(app: FastAPI):
    @app.exception_handler(ApiError)
    async def api_error(_req: Request, exc: ApiError):
        return _json(exc.status, exc.error, exc.message)

    @app.exception_handler(RequestValidationError)
    async def validation_error(_req: Request, _exc: RequestValidationError):
        return _json(400, "validation_error", "Request body must be valid JSON")

    @app.exception_handler(StarletteHTTPException)
    async def http_error(_req: Request, exc: StarletteHTTPException):
        if exc.status_code == 404:
            return _json(404, "not_found", "Not found")
        if exc.status_code == 405:
            return _json(405, "method_not_allowed", "Method not allowed")
        return _json(exc.status_code, "error", str(exc.detail))

    @app.exception_handler(Exception)
    async def server_error(_req: Request, _exc: Exception):
        return _json(500, "server_error", "Something went wrong")


# ---- input helpers ----

def as_object(payload):
    """The request body must be a JSON object."""
    if not isinstance(payload, dict):
        raise bad_request("Request body must be a JSON object")
    return payload


def is_cents(value):
    """Strict integer cents: real ints only (no floats, strings, or bools)."""
    return type(value) is int


def is_date(value):
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        return False
    try:
        datetime.strptime(value, "%Y-%m-%d")
        return True
    except ValueError:
        return False


def check_month(month):
    if not isinstance(month, str) or not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", month):
        raise bad_request("Month must be YYYY-MM")
    return month


def clean_text(value):
    """Trimmed string, or "" if the value is not a string."""
    return value.strip() if isinstance(value, str) else ""
