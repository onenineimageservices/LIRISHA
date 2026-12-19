"""
Gallery Blueprint.
Provides dynamic REST endpoints for portfolio gallery tabs and before/after comparisons.
"""
from flask import Blueprint, request
from app.repositories.gallery_repository import GalleryRepository
from app.utils.response import success_response
from app.utils.audit import record_audit_log
from app.utils.cache import cache_get, cache_set, cache_invalidate_prefix
from app.extensions.database import is_db_online
from app.errors.exceptions import NotFoundError, ValidationError, DatabaseError
from app.middleware.auth_middleware import admin_required, require_admin
from app.utils.request_parsing import get_json_body, require_string_fields

gallery_bp = Blueprint("gallery", __name__)
gallery_repo = GalleryRepository()
_PUBLIC_CACHE_HEADER = "no-cache, must-revalidate"


@gallery_bp.route("", methods=["GET"])
def get_gallery_tabs():
    """
    GET /api/v1/gallery
    Returns list of all active gallery tabs and their items.
    ?include_hidden=1 (hidden tabs) is admin-only.
    """
    include_hidden = request.args.get("include_hidden") == "1"
    if include_hidden:
        require_admin()
    cache_key = "gallery:all:with_hidden" if include_hidden else "gallery:all"
    if request.args.get("fresh") != "1":
        cached = cache_get(cache_key)
        if cached is not None:
            return success_response(data=cached, message="Gallery tabs retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)

    if not is_db_online():
        raise DatabaseError()
    tabs = gallery_repo.find_all_tabs(active_only=not include_hidden)
    if tabs:
        cache_set(cache_key, tabs, ttl_seconds=300.0)
    return success_response(data=tabs, message="Gallery tabs retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)


@gallery_bp.route("/reorder", methods=["PUT"])
@admin_required
def reorder_gallery_tabs():
    """
    PUT /api/v1/gallery/reorder
    Bulk updates displayOrder of portfolio gallery tabs.
    """
    body = get_json_body()
    items = body.get("items") or body.get("order")
    if not isinstance(items, list) or len(items) == 0:
        raise ValidationError(message="A non-empty 'items' or 'order' list is required")
    bdata = gallery_repo.find_all_tabs()
    updated = gallery_repo.reorder(items)
    cache_invalidate_prefix("gallery:")
    record_audit_log(
        entity_type="gallery_tab",
        entity_id="reorder",
        action="BULK_UPDATE",
        bdata=[{"id": t["id"], "displayOrder": t.get("displayOrder", 0)} for t in bdata],
        adata=[{"id": t["id"], "displayOrder": t.get("displayOrder", 0)} for t in updated],
        summary=f"Reordered {len(updated)} portfolio gallery categories",
    )
    return success_response(data=updated, message="Gallery tabs reordered successfully")


@gallery_bp.route("/<tab_id>", methods=["GET"])
def get_gallery_tab_by_id(tab_id: str):
    """
    GET /api/v1/gallery/<tab_id>
    Returns details of a specific gallery tab.
    Hidden tabs require ?include_hidden=1 and an admin token.
    """
    include_hidden = request.args.get("include_hidden") == "1"
    if include_hidden:
        require_admin()
    cache_key = f"gallery:tab:{tab_id}:with_hidden" if include_hidden else f"gallery:tab:{tab_id}"
    if request.args.get("fresh") != "1":
        cached = cache_get(cache_key)
        if cached is not None:
            return success_response(data=cached, message="Gallery tab retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)

    tab = gallery_repo.find_tab_by_id(tab_id, active_only=not include_hidden)
    if not tab:
        raise NotFoundError(message=f"Gallery tab '{tab_id}' not found")
    cache_set(cache_key, tab, ttl_seconds=300.0)
    return success_response(data=tab, message="Gallery tab retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)


@gallery_bp.route("", methods=["POST"])
@admin_required
def create_gallery_tab():
    """POST /api/v1/gallery"""
    body = get_json_body()
    require_string_fields(body, ("id", "name"))
    bdata = gallery_repo.find_tab_by_id(body["id"])
    created = gallery_repo.upsert(body)
    cache_invalidate_prefix("gallery:")
    record_audit_log(
        entity_type="gallery_tab",
        entity_id=created["id"],
        action="UPDATE" if bdata else "CREATE",
        bdata=bdata,
        adata=created,
        summary=f"{'Updated' if bdata else 'Created'} portfolio tab '{created.get('name', created['id'])}'",
    )
    return success_response(data=created, message="Gallery tab created successfully")


@gallery_bp.route("/<tab_id>", methods=["PUT"])
@admin_required
def update_gallery_tab(tab_id: str):
    """PUT /api/v1/gallery/<tab_id>"""
    body = get_json_body()
    bdata = gallery_repo.find_tab_by_id(tab_id)
    body["id"] = tab_id
    if "displayOrder" not in body and "display_order" not in body and bdata:
        body["displayOrder"] = bdata.get("displayOrder", 0)
    updated = gallery_repo.upsert(body)
    cache_invalidate_prefix("gallery:")
    record_audit_log(
        entity_type="gallery_tab",
        entity_id=tab_id,
        action="UPDATE" if bdata else "CREATE",
        bdata=bdata,
        adata=updated,
        summary=f"{'Updated' if bdata else 'Created'} portfolio tab '{updated.get('name', tab_id)}'",
    )
    return success_response(data=updated, message="Gallery tab updated successfully")


@gallery_bp.route("/<tab_id>", methods=["DELETE"])
@admin_required
def delete_gallery_tab(tab_id: str):
    """DELETE /api/v1/gallery/<tab_id>"""
    bdata = gallery_repo.find_tab_by_id(tab_id)
    deleted = gallery_repo.delete(tab_id)
    if not deleted:
        raise NotFoundError(message=f"Gallery tab '{tab_id}' not found")
    cache_invalidate_prefix("gallery:")
    record_audit_log(
        entity_type="gallery_tab",
        entity_id=tab_id,
        action="DELETE",
        bdata=bdata,
        adata=None,
        summary=f"Deleted portfolio tab '{(bdata or {}).get('name', tab_id)}'",
    )
    return success_response(data={"id": tab_id}, message="Gallery tab deleted successfully")

