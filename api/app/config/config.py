"""
Application Configuration Classes.

Fail-closed rules:
- Development conveniences (throwaway secrets, local DB URL) apply ONLY when
  FLASK_ENV=development is set explicitly.
- In every other environment (including FLASK_ENV unset) SECRET_KEY,
  JWT_SECRET_KEY and DATABASE_URL must come from the environment, or the
  app refuses to start. There are no fallback/default secrets.
- JWT algorithm is pinned to HS256 in code, not configurable.
"""
import os
import urllib.parse
from pathlib import Path
from typing import List, Type
from dotenv import load_dotenv

# Ensure api/.env is always loaded regardless of current working directory
_API_DIR = Path(__file__).resolve().parent.parent.parent
_ENV_FILE = _API_DIR / ".env"
if _ENV_FILE.exists():
    load_dotenv(_ENV_FILE)
load_dotenv()


def sanitize_database_url(url: str) -> str:
    """
    Safely normalizes DATABASE_URL:
    1. Handles passwords containing unencoded special characters ('@', '#', '*')
    2. Ensures sslmode=require for cloud-hosted databases like Supabase
    """
    if not url or not url.startswith(("postgresql://", "postgres://")):
        return url

    prefix = "postgresql://" if url.startswith("postgresql://") else "postgres://"
    remainder = url[len(prefix):]

    if "@" not in remainder:
        return url

    # Split from right side to identify the genuine host:port/db
    user_pass_part, host_db_part = remainder.rsplit("@", 1)
    if ":" not in user_pass_part:
        return url

    user, raw_password = user_pass_part.split(":", 1)
    unquoted = urllib.parse.unquote(raw_password)
    encoded_pass = urllib.parse.quote(unquoted, safe="")
    normalized = f"{prefix}{user}:{encoded_pass}@{host_db_part}"

    # Ensure sslmode=require for Supabase / cloud connections
    if "supabase.com" in normalized and "sslmode" not in normalized:
        separator = "&" if "?" in normalized else "?"
        normalized = f"{normalized}{separator}sslmode=require"

    return normalized

# Production site + known preview origin + local dev. Used when CORS_ORIGINS
# is unset, and as the safe fallback if it is set to "*".
DEFAULT_CORS_ORIGINS: List[str] = [
    "https://www.onenineimageservices.com",
    "https://onenineimageservices.com",
    "https://lirisha1.vercel.app",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

# Prefixes of the old built-in development defaults. A production secret
# starting with one of these is treated as "not configured".
_WEAK_SECRET_PREFIXES = ("dev-secret", "jwt-secret", "change-me")


def _env_int(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, "") or default)
    except (TypeError, ValueError):
        return default


def parse_cors_origins(raw: str | None) -> List[str]:
    """Parses CORS_ORIGINS into an explicit allowlist.

    "*" is never honoured (it would reflect any origin with credentials);
    it falls back to DEFAULT_CORS_ORIGINS.
    """
    if raw is None or not raw.strip():
        return list(DEFAULT_CORS_ORIGINS)
    origins = []
    for origin in raw.split(","):
        origin = origin.strip().rstrip("/")
        if origin and origin != "*" and origin not in origins:
            origins.append(origin)
    return origins or list(DEFAULT_CORS_ORIGINS)


class Config:
    """Base Configuration. Secrets/DB come from the environment only."""

    SECRET_KEY: str | None = os.getenv("SECRET_KEY") or None
    DATABASE_URL: str | None = sanitize_database_url(os.getenv("DATABASE_URL") or "") or None
    DB_MIN_CONN: int = _env_int("DB_MIN_CONN", 1)
    DB_MAX_CONN: int = _env_int("DB_MAX_CONN", 5)
    DB_TIMEOUT: int = _env_int("DB_TIMEOUT", 15)

    JWT_SECRET_KEY: str | None = os.getenv("JWT_SECRET_KEY") or None
    JWT_ALGORITHM: str = "HS256"  # pinned; JWT_ALGORITHM env is ignored
    JWT_ACCESS_TOKEN_EXPIRES_MINUTES: int = _env_int("JWT_ACCESS_TOKEN_EXPIRES_MINUTES", 60)

    CORS_ORIGINS: List[str] = parse_cors_origins(os.getenv("CORS_ORIGINS"))

    # Reject oversized request bodies (CMS JSON / Dropbox uploads).
    MAX_CONTENT_LENGTH: int = _env_int("MAX_CONTENT_LENGTH", 25 * 1024 * 1024)

    # Login brute-force protection (in-memory, per process).
    LOGIN_RATE_LIMIT_ENABLED: bool = os.getenv("LOGIN_RATE_LIMIT_ENABLED", "true").lower() not in ("false", "0", "no")
    LOGIN_RATE_LIMIT_MAX_FAILURES: int = _env_int("LOGIN_RATE_LIMIT_MAX_FAILURES", 10)
    LOGIN_RATE_LIMIT_WINDOW_SECONDS: int = _env_int("LOGIN_RATE_LIMIT_WINDOW_SECONDS", 300)

    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")
    TESTING: bool = False
    DEBUG: bool = False


class DevelopmentConfig(Config):
    """Development Configuration. Only used when FLASK_ENV=development."""

    DEBUG: bool = True
    LOG_LEVEL: str = "DEBUG"
    # Throwaway local-only values; validate_config() rejects these anywhere else.
    SECRET_KEY: str = os.getenv("SECRET_KEY") or "dev-secret-local-only-do-not-use-in-production"
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY") or "jwt-secret-local-only-do-not-use-in-production"
    DATABASE_URL: str = sanitize_database_url(
        os.getenv("DATABASE_URL") or "postgresql://postgres@localhost:5432/lirisha_db"
    )


class ProductionConfig(Config):
    """Production Configuration. No defaults for secrets or DATABASE_URL."""

    DEBUG: bool = False
    LOG_LEVEL: str = "INFO"


class TestingConfig(Config):
    """Testing Configuration (explicit test-only values, local DB)."""

    TESTING: bool = True
    DEBUG: bool = True
    SECRET_KEY: str = "test-secret-key-for-pytest-only-0123456789"
    JWT_SECRET_KEY: str = "test-jwt-secret-key-for-pytest-only-0123456789"
    DATABASE_URL: str = "postgresql://postgres@localhost:5432/lirisha_test_db"
    LOG_LEVEL: str = "ERROR"


def _is_weak_secret(value) -> bool:
    return (
        not value
        or not isinstance(value, str)
        or value.lower().startswith(_WEAK_SECRET_PREFIXES)
    )


def validate_config(config: dict) -> None:
    """Fail closed outside explicit development/testing.

    Raises RuntimeError naming the missing/weak settings (never values).
    """
    if config.get("TESTING"):
        return
    if os.getenv("FLASK_ENV", "").strip().lower() == "development":
        return
    problems = []
    if _is_weak_secret(config.get("SECRET_KEY")):
        problems.append("SECRET_KEY")
    if _is_weak_secret(config.get("JWT_SECRET_KEY")):
        problems.append("JWT_SECRET_KEY")
    if not config.get("DATABASE_URL"):
        problems.append("DATABASE_URL")
    if problems:
        raise RuntimeError(
            "Refusing to start: missing or weak required environment "
            "variable(s): " + ", ".join(problems) + ". Set them in the "
            "environment (or set FLASK_ENV=development for local development)."
        )


def get_config() -> Type[Config]:
    """Factory function to get config based on FLASK_ENV environment variable.

    Unset/unknown FLASK_ENV means production (fail closed), not development.
    """
    env = os.getenv("FLASK_ENV", "").strip().lower()
    if env == "development":
        return DevelopmentConfig
    if env == "testing":
        return TestingConfig
    return ProductionConfig
