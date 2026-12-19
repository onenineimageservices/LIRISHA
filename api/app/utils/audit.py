"""
Audit Logging Utility.
Extracts the authenticated user (who made the change) and client system IP address
from the Flask request context and writes complete before/after snapshots (bdata/adata)
to the audit_logs PostgreSQL table.
"""
import logging
from typing import Any, Dict, Optional
from flask import current_app, g, has_request_context, request

from app.repositories.audit_log_repository import AuditLogRepository
from app.repositories.user_repository import UserRepository
from app.utils.security import decode_access_token

logger = logging.getLogger("app.audit")

_audit_repo = AuditLogRepository()


def get_client_ip() -> tuple[str, str]:
    """
    Returns (primary_client_ip, raw_forwarded_for_header).
    Inspects CF-Connecting-IP, X-Forwarded-For, X-Real-IP, and request.remote_addr.
    """
    if not has_request_context():
        return ("system", "")

    forwarded_for = (request.headers.get("X-Forwarded-For") or "").strip()
    cf_ip = (request.headers.get("CF-Connecting-IP") or "").strip()
    real_ip = (request.headers.get("X-Real-IP") or "").strip()
    remote_addr = (request.remote_addr or "").strip()

    candidate = ""
    if cf_ip:
        candidate = cf_ip
    elif forwarded_for:
        candidate = forwarded_for.split(",")[0].strip()
    elif real_ip:
        candidate = real_ip
    else:
        candidate = remote_addr

    if candidate.startswith("::ffff:"):
        candidate = candidate[7:]

    return (candidate or "unknown", forwarded_for)


def get_request_actor() -> Dict[str, Any]:
    """
    Resolves the authenticated user responsible for the current request.
    Checks flask.g.current_user first, then decodes the Authorization Bearer JWT if present.
    Also looks up the full name from users table when a user ID is available.
    """
    actor: Dict[str, Any] = {
        "user_id": None,
        "email": "anonymous",
        "name": "System / Unauthenticated",
        "role": "",
    }

    if not has_request_context():
        actor["email"] = "system"
        actor["name"] = "System Process"
        return actor

    cached = getattr(g, "_audit_actor", None)
    if cached:
        return cached

    payload = getattr(g, "current_user", None)
    if not payload:
        auth_header = request.headers.get("Authorization") or ""
        parts = auth_header.split()
        if len(parts) == 2 and parts[0].lower() == "bearer":
            try:
                secret_key = current_app.config.get("JWT_SECRET_KEY")
                payload = decode_access_token(parts[1], secret_key=secret_key)
            except Exception:
                payload = None

    if payload:
        sub = payload.get("sub")
        user_id: Optional[int] = None
        if sub is not None:
            try:
                user_id = int(sub)
            except (TypeError, ValueError):
                user_id = None

        email = payload.get("email") or ""
        role = payload.get("role") or ""
        full_name = ""

        if user_id:
            try:
                user = UserRepository().find_by_id(user_id)
                if user:
                    email = email or user.email
                    role = role or user.role
                    full_name = f"{user.first_name or ''} {user.last_name or ''}".strip()
            except Exception:
                pass

        actor = {
            "user_id": user_id,
            "email": email or f"user#{user_id or 'unknown'}",
            "name": full_name or email or "Authenticated User",
            "role": role,
        }

    g._audit_actor = actor
    return actor


def record_audit_log(
    *,
    entity_type: str,
    entity_id: str,
    action: str,
    bdata: Any = None,
    adata: Any = None,
    summary: str = "",
) -> Optional[Dict[str, Any]]:
    """
    Persists an audit log entry containing before data (bdata), after data (adata),
    the acting user, and the system IP address / request context.
    """
    try:
        actor = get_request_actor()
        ip_address, forwarded_for = get_client_ip()
        user_agent = ""
        method = ""
        path = ""
        if has_request_context():
            user_agent = (request.headers.get("User-Agent") or "").strip()
            method = request.method or ""
            path = request.path or ""

        return _audit_repo.create(
            entity_type=entity_type,
            entity_id=str(entity_id),
            action=action.upper(),
            summary=summary,
            bdata=bdata,
            adata=adata,
            changed_by_user_id=actor["user_id"],
            changed_by_email=actor["email"],
            changed_by_name=actor["name"],
            changed_by_role=actor["role"],
            ip_address=ip_address,
            forwarded_for=forwarded_for,
            user_agent=user_agent,
            request_method=method,
            request_path=path,
        )
    except Exception as e:
        logger.warning(f"Failed writing audit log for {entity_type}/{entity_id}: {e}")
        return None
