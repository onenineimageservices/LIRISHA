"""
Pages CMS Blueprint.
Provides dynamic REST endpoints for page-by-page content and sections.
"""
from flask import Blueprint, request
from app.repositories.page_repository import PageRepository
from app.utils.response import success_response, created_response
from app.utils.audit import record_audit_log
from app.utils.cache import cache_get, cache_set, cache_invalidate_prefix
from app.extensions.database import is_db_online
from app.errors.exceptions import NotFoundError, ValidationError, DatabaseError

pages_bp = Blueprint("pages", __name__)
page_repo = PageRepository()
_PUBLIC_CACHE_HEADER = "no-cache, must-revalidate"


@pages_bp.route("", methods=["GET"])
def get_pages():
    """
    GET /api/v1/pages
    Returns list of all available dynamic pages.
    """
    if request.args.get("fresh") != "1":
        cached = cache_get("pages:all")
        if cached is not None:
            return success_response(data=cached, message="Pages retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)

    if not is_db_online():
        raise DatabaseError(message="Backend database is temporarily unavailable")
    pages = page_repo.find_all()
    if pages:
        cache_set("pages:all", pages, ttl_seconds=300.0)
    return success_response(data=pages, message="Pages retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)


@pages_bp.route("/<slug>", methods=["GET"])
def get_page_by_slug(slug: str):
    """
    GET /api/v1/pages/<slug>
    Returns dynamic content, hero, and sections for a specific page.
    """
    cache_key = f"pages:slug:{slug}"
    if request.args.get("fresh") != "1":
        cached = cache_get(cache_key)
        if cached is not None:
            return success_response(data=cached, message="Page content retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)

    if not is_db_online():
        raise DatabaseError(message="Backend database is temporarily unavailable")
    page = page_repo.find_by_slug(slug)
    if not page:
        raise NotFoundError(message=f"Page '{slug}' not found")
    cache_set(cache_key, page, ttl_seconds=300.0)
    return success_response(data=page, message="Page content retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)


@pages_bp.route("/<slug>", methods=["PUT", "POST"])
def upsert_page(slug: str):
    """
    PUT /api/v1/pages/<slug>
    Updates or creates dynamic page content.
    """
    body = request.get_json() or {}
    title = body.get("title")
    if not title:
        raise ValidationError(message="Page title is required")

    meta_description = body.get("metaDescription", body.get("meta_description", ""))
    hero = body.get("hero", {})
    sections = body.get("sections", [])

    bdata = page_repo.find_by_slug(slug)
    updated_page = page_repo.upsert_page(
        slug=slug,
        title=title,
        meta_description=meta_description,
        hero=hero,
        sections=sections
    )
    cache_invalidate_prefix("pages:")
    record_audit_log(
        entity_type="page",
        entity_id=slug,
        action="UPDATE" if bdata else "CREATE",
        bdata=bdata,
        adata=updated_page,
        summary=f"{'Updated' if bdata else 'Created'} page '/{slug}' ({title})",
    )
    return success_response(data=updated_page, message="Page content saved successfully")
