"""
Services Blueprint.
Provides dynamic REST endpoints for service categories and sub-services.
"""
from flask import Blueprint, request
from app.repositories.service_repository import ServiceRepository
from app.utils.response import success_response
from app.utils.audit import record_audit_log
from app.utils.cache import cache_get, cache_set, cache_invalidate_prefix
from app.extensions.database import is_db_online
from app.errors.exceptions import NotFoundError, ValidationError, DatabaseError
from app.middleware.auth_middleware import admin_required, require_admin
from app.utils.request_parsing import get_json_body, require_string_fields

services_bp = Blueprint("services", __name__)
service_repo = ServiceRepository()
_PUBLIC_CACHE_HEADER = "no-cache, must-revalidate"


@services_bp.route("", methods=["GET"])
def get_services():
    """
    GET /api/v1/services
    Returns list of service categories.
    Pass ?include_hidden=1 to include hidden (is_active=FALSE) services for admin management.
    """
    include_hidden = request.args.get("include_hidden") == "1"
    if include_hidden:
        require_admin()
    cache_key = "services:all:with_hidden" if include_hidden else "services:all"

    if request.args.get("fresh") != "1":
        cached = cache_get(cache_key)
        if cached is not None:
            return success_response(data=cached, message="Services retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)

    if not is_db_online():
        raise DatabaseError()
    services = service_repo.find_all(active_only=not include_hidden)
    if services:
        cache_set(cache_key, services, ttl_seconds=300.0)
    return success_response(data=services, message="Services retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)


@services_bp.route("/reorder", methods=["PUT"])
@admin_required
def reorder_services():
    """
    PUT /api/v1/services/reorder
    Bulk updates displayOrder of services.
    Accepts { items: [{ id, displayOrder }] } or { order: [id1, id2, ...] }.
    """
    body = get_json_body()
    items = body.get("items") or body.get("order")
    if not isinstance(items, list) or len(items) == 0:
        raise ValidationError(message="A non-empty 'items' or 'order' list is required")
    bdata = service_repo.find_all(active_only=False)
    updated = service_repo.reorder(items)
    cache_invalidate_prefix("services:")
    record_audit_log(
        entity_type="service",
        entity_id="reorder",
        action="BULK_UPDATE",
        bdata=[{"id": s["id"], "displayOrder": s.get("displayOrder", 0)} for s in bdata],
        adata=[{"id": s["id"], "displayOrder": s.get("displayOrder", 0)} for s in updated],
        summary=f"Reordered {len(updated)} services",
    )
    return success_response(data=updated, message="Services reordered successfully")


@services_bp.route("/<identifier>", methods=["GET"])
def get_service_by_id(identifier: str):
    """
    GET /api/v1/services/<identifier>
    Returns details of a specific service by slug or id.
    """
    include_hidden = request.args.get("include_hidden") == "1"
    if include_hidden:
        require_admin()
    cache_key = f"services:item:{identifier}:with_hidden" if include_hidden else f"services:item:{identifier}"
    if request.args.get("fresh") != "1":
        cached = cache_get(cache_key)
        if cached is not None:
            return success_response(data=cached, message="Service retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)

    if not is_db_online():
        raise DatabaseError()
    service = service_repo.find_by_slug_or_id(identifier, active_only=not include_hidden)
    if not service:
        raise NotFoundError(message=f"Service '{identifier}' not found")
    cache_set(cache_key, service, ttl_seconds=300.0)
    return success_response(data=service, message="Service retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)


@services_bp.route("", methods=["POST"])
@admin_required
def create_service():
    """POST /api/v1/services"""
    body = get_json_body()
    require_string_fields(body, ("id", "name"))
    bdata = service_repo.find_by_slug_or_id(body["id"], active_only=False)
    created = service_repo.upsert(body)
    cache_invalidate_prefix("services:")
    record_audit_log(
        entity_type="service",
        entity_id=created["id"],
        action="UPDATE" if bdata else "CREATE",
        bdata=bdata,
        adata=created,
        summary=f"{'Updated' if bdata else 'Created'} service '{created.get('name', created['id'])}'",
    )
    return success_response(data=created, message="Service created successfully")


@services_bp.route("/<identifier>", methods=["PUT"])
@admin_required
def update_service(identifier: str):
    """PUT /api/v1/services/<identifier>"""
    body = get_json_body()
    bdata = service_repo.find_by_slug_or_id(identifier, active_only=False)
    body["id"] = identifier
    if "displayOrder" not in body and "display_order" not in body and bdata:
        body["displayOrder"] = bdata.get("displayOrder", 0)
    updated = service_repo.upsert(body)
    cache_invalidate_prefix("services:")
    record_audit_log(
        entity_type="service",
        entity_id=identifier,
        action="UPDATE" if bdata else "CREATE",
        bdata=bdata,
        adata=updated,
        summary=f"{'Updated' if bdata else 'Created'} service '{updated.get('name', identifier)}'",
    )
    return success_response(data=updated, message="Service updated successfully")


@services_bp.route("/<identifier>", methods=["DELETE"])
@admin_required
def delete_service(identifier: str):
    """DELETE /api/v1/services/<identifier>"""
    bdata = service_repo.find_by_slug_or_id(identifier, active_only=False)
    deleted = service_repo.delete(identifier)
    if not deleted:
        raise NotFoundError(message=f"Service '{identifier}' not found")
    cache_invalidate_prefix("services:")
    record_audit_log(
        entity_type="service",
        entity_id=identifier,
        action="DELETE",
        bdata=bdata,
        adata=None,
        summary=f"Deleted service '{(bdata or {}).get('name', identifier)}'",
    )
    return success_response(data={"id": identifier}, message="Service deleted successfully")

