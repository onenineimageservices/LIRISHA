"""
Authentication Middleware Decorators.
Protect endpoints requiring valid Bearer JWT tokens / admin role.
"""
from functools import wraps
from typing import Optional

from flask import request, g, current_app

from app.utils.security import decode_access_token
from app.errors.exceptions import AuthenticationError, AuthorizationError
from app.errors.codes import ErrorCode


def _bearer_token() -> Optional[str]:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header:
        return None
    parts = auth_header.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise AuthenticationError(
            message="Invalid Authorization header format. Expected 'Bearer <token>'",
            code=ErrorCode.INVALID_TOKEN,
        )
    return parts[1]


def _decode(token: str) -> dict:
    secret_key = current_app.config.get("JWT_SECRET_KEY")
    # Algorithm is pinned to HS256 in app.utils.security.
    payload = decode_access_token(token, secret_key=secret_key)
    if payload.get("sub") in (None, ""):
        raise AuthenticationError(message="Invalid token", code=ErrorCode.INVALID_TOKEN)
    return payload


def current_user_optional() -> Optional[dict]:
    """Returns the JWT payload if a valid Bearer token was sent, else None.

    Never raises: used by public GET endpoints that expose extra data
    (hidden/unpublished/sensitive settings) only to admins.
    """
    cached = getattr(g, "current_user", None)
    if cached:
        return cached
    try:
        token = _bearer_token()
        if not token:
            return None
        payload = _decode(token)
    except Exception:
        return None
    g.current_user = payload
    return payload


def is_admin_request() -> bool:
    user = current_user_optional()
    return bool(user and user.get("role") == "admin")


def require_admin() -> dict:
    """Raises 401/403 unless the request carries a valid admin JWT."""
    token = _bearer_token()
    if not token:
        raise AuthenticationError(
            message="Missing Authorization header",
            code=ErrorCode.AUTHENTICATION_ERROR,
        )
    payload = _decode(token)
    g.current_user = payload
    if payload.get("role") != "admin":
        raise AuthorizationError("Only administrators can perform this action.")
    return payload


def jwt_required(optional: bool = False):
    """
    Decorator requiring valid Authorization Bearer JWT header.
    Stores current token payload in flask.g.current_user.
    With optional=True, a missing/invalid token means anonymous access.
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if optional:
                g.current_user = current_user_optional()
                return f(*args, **kwargs)
            token = _bearer_token()
            if not token:
                raise AuthenticationError(
                    message="Missing Authorization header",
                    code=ErrorCode.AUTHENTICATION_ERROR,
                )
            g.current_user = _decode(token)
            return f(*args, **kwargs)

        return decorated_function
    return decorator


def admin_required(f):
    """Decorator requiring a valid JWT whose role is 'admin' (401/403)."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        require_admin()
        return f(*args, **kwargs)

    return decorated_function
