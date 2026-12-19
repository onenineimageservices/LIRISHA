"""
Defensive request parsing helpers.

Malformed JSON / non-object bodies / non-integer query params must produce
422 validation errors, never 500s.
"""
from typing import Any, Dict

from flask import request

from app.errors.exceptions import ValidationError


def get_json_body(required: bool = False) -> Dict[str, Any]:
    """Returns the JSON request body as a dict.

    Empty body -> {} (unless required). Malformed JSON or a non-object
    JSON value (list/string/number) -> ValidationError (422).
    """
    raw = request.get_data(cache=True)
    if not raw or not raw.strip():
        if required:
            raise ValidationError(message="A JSON request body is required")
        return {}
    parsed = request.get_json(silent=True)
    if parsed is None:
        raise ValidationError(message="Request body must be valid JSON")
    if not isinstance(parsed, dict):
        raise ValidationError(message="Request body must be a JSON object")
    return parsed


def parse_int_arg(name: str, default: int) -> int:
    """Parses an integer query parameter; invalid values -> 422."""
    raw = request.args.get(name)
    if raw is None or raw == "":
        return default
    try:
        return int(raw)
    except (TypeError, ValueError):
        raise ValidationError(message=f"Query parameter '{name}' must be an integer")


def require_string_fields(body: Dict[str, Any], fields) -> None:
    """Each named field must be a non-empty string, else 422."""
    for field in fields:
        value = body.get(field)
        if not isinstance(value, str) or not value.strip():
            raise ValidationError(message=f"'{field}' is required and must be a non-empty string")
