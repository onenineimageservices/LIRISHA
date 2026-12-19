"""
Security Utility.
Provides password hashing using werkzeug.security (PBKDF2/Scrypt) and JWT token generation & verification.
JWT algorithm is pinned to HS256; it is not configurable via environment.
"""
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional
import jwt
from werkzeug.security import generate_password_hash, check_password_hash

from app.errors.exceptions import AuthenticationError, ServiceUnavailableError
from app.errors.codes import ErrorCode

JWT_ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    """Hashes a raw password securely."""
    return generate_password_hash(password, method="scrypt")


def verify_password(password: str, password_hash: str) -> bool:
    """Verifies a raw password against its stored hash."""
    if not password_hash:
        return False
    try:
        return check_password_hash(password_hash, password)
    except (ValueError, TypeError):
        return False


def _require_secret(secret_key: Optional[str]) -> str:
    if not secret_key:
        # Fail closed: never fall back to a default/guessable secret.
        raise ServiceUnavailableError(message="Authentication is not configured")
    return secret_key


def create_access_token(
    subject: str | int,
    secret_key: str,
    algorithm: str = JWT_ALGORITHM,
    expires_minutes: int = 60,
    additional_claims: Optional[Dict[str, Any]] = None,
) -> str:
    """Generates a signed JWT access token (HS256, pinned)."""
    secret_key = _require_secret(secret_key)
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=expires_minutes)

    payload = {
        "sub": str(subject),
        "iat": now,
        "exp": expires_at,
    }
    if additional_claims:
        # Reserved claims cannot be overridden by callers.
        claims = {k: v for k, v in additional_claims.items() if k not in ("sub", "iat", "exp")}
        payload.update(claims)

    return jwt.encode(payload, secret_key, algorithm=JWT_ALGORITHM)


def decode_access_token(
    token: str, secret_key: str, algorithm: str = JWT_ALGORITHM
) -> Dict[str, Any]:
    """Decodes and validates a JWT access token (HS256 only)."""
    secret_key = _require_secret(secret_key)
    try:
        payload = jwt.decode(
            token,
            secret_key,
            algorithms=[JWT_ALGORITHM],
            options={"require": ["exp", "iat", "sub"]},
        )
        return payload
    except jwt.ExpiredSignatureError:
        raise AuthenticationError(
            message="Token has expired", code=ErrorCode.TOKEN_EXPIRED
        )
    except jwt.InvalidTokenError:
        raise AuthenticationError(
            message="Invalid token", code=ErrorCode.INVALID_TOKEN
        )
