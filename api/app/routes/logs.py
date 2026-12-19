"""
Audit Logs Blueprint.
Exposes endpoints for inspecting content change history (bdata, adata, actor, IP address).
"""
from flask import Blueprint, request
from app.repositories.audit_log_repository import AuditLogRepository
from app.utils.response import success_response
from app.errors.exceptions import NotFoundError
from app.middleware.auth_middleware import admin_required

logs_bp = Blueprint("logs", __name__)
audit_repo = AuditLogRepository()


@logs_bp.route("", methods=["GET"])
@admin_required
def list_audit_logs():
    """
    GET /api/v1/logs?entity_type=&entity_id=&action=&search=&page=1&page_size=50
    Returns paginated audit logs ordered newest-first with bdata, adata, actor, and system IP.
    """
    entity_type = (request.args.get("entity_type") or "").strip() or None
    entity_id = (request.args.get("entity_id") or "").strip() or None
    action = (request.args.get("action") or "").strip().upper() or None
    search = (request.args.get("search") or "").strip() or None

    try:
        page = max(1, int(request.args.get("page", 1)))
    except ValueError:
        page = 1
    try:
        page_size = max(1, min(200, int(request.args.get("page_size", 50))))
    except ValueError:
        page_size = 50

    items, total = audit_repo.find_all(
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        search=search,
        page=page,
        page_size=page_size,
    )

    return success_response(
        data={
            "items": items,
            "total": total,
            "page": page,
            "pageSize": page_size,
            "totalPages": max(1, (total + page_size - 1) // page_size),
        },
        message="Audit logs retrieved successfully",
    )


@logs_bp.route("/<int:log_id>", methods=["GET"])
@admin_required
def get_audit_log_detail(log_id: int):
    """
    GET /api/v1/logs/<log_id>
    Returns a single audit log entry by ID.
    """
    entry = audit_repo.find_by_id(log_id)
    if not entry:
        raise NotFoundError(message=f"Audit log '{log_id}' not found")
    return success_response(data=entry, message="Audit log retrieved successfully")
