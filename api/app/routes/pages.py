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
from app.middleware.auth_middleware import admin_required, require_admin
from app.utils.request_parsing import get_json_body
from app.utils.geo import country_from_headers, should_show_pricing


def _pricing_geo_hidden_for_public() -> bool:
    """True when this unauthenticated request is located in India.

    Authenticated admins are never geo-blocked, so the pricing editor
    keeps working from India. A request with an Authorization header is
    only exempt when it carries a valid admin token.
    """
    if should_show_pricing(country_from_headers(request.headers)):
        return False
    if request.headers.get("Authorization"):
        try:
            require_admin()
            return False
        except Exception:
            return True
    return True

pages_bp = Blueprint("pages", __name__)
page_repo = PageRepository()
_PUBLIC_CACHE_HEADER = "no-cache, must-revalidate"


@pages_bp.route("", methods=["GET"])
def get_pages():
    """
    GET /api/v1/pages
    Returns published pages. ?include_unpublished=1 is admin-only.
    """
    include_unpublished = request.args.get("include_unpublished") == "1"
    if include_unpublished:
        require_admin()
    hide_pricing = (not include_unpublished) and _pricing_geo_hidden_for_public()
    cache_key = "pages:all:with_unpublished" if include_unpublished else "pages:all"
    if request.args.get("fresh") != "1":
        cached = cache_get(cache_key)
        if cached is not None:
            data = (
                [pg for pg in cached if pg.get("slug") != "pricing"]
                if hide_pricing
                else cached
            )
            return success_response(data=data, message="Pages retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)

    if not is_db_online():
        raise DatabaseError()
    pages = page_repo.find_all(published_only=not include_unpublished)
    if pages:
        cache_set(cache_key, pages, ttl_seconds=300.0)
    data = (
        [pg for pg in pages if pg.get("slug") != "pricing"]
        if hide_pricing
        else pages
    )
    return success_response(data=data, message="Pages retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)


@pages_bp.route("/<slug>", methods=["GET"])
def get_page_by_slug(slug: str):
    """
    GET /api/v1/pages/<slug>
    Returns dynamic content, hero, and sections for a specific page.
    Unpublished pages require ?include_unpublished=1 and an admin token.
    """
    include_unpublished = request.args.get("include_unpublished") == "1"
    if include_unpublished:
        require_admin()
    if slug == "pricing" and not include_unpublished and _pricing_geo_hidden_for_public():
        raise NotFoundError(message=f"Page '{slug}' not found")
    cache_key = f"pages:slug:{slug}:with_unpublished" if include_unpublished else f"pages:slug:{slug}"
    if request.args.get("fresh") != "1":
        cached = cache_get(cache_key)
        if cached is not None:
            return success_response(data=cached, message="Page content retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)

    if not is_db_online():
        raise DatabaseError()
    page = page_repo.find_by_slug(slug, published_only=not include_unpublished)
    if not page:
        raise NotFoundError(message=f"Page '{slug}' not found")
    cache_set(cache_key, page, ttl_seconds=300.0)
    return success_response(data=page, message="Page content retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)


@pages_bp.route("/<slug>", methods=["PUT", "POST"])
@admin_required
def upsert_page(slug: str):
    """
    PUT /api/v1/pages/<slug>
    Updates or creates dynamic page content.
    """
    body = get_json_body()
    title = body.get("title")
    if not isinstance(title, str) or not title.strip():
        raise ValidationError(message="Page title is required")

    meta_description = body.get("metaDescription", body.get("meta_description", ""))
    if not isinstance(meta_description, str):
        raise ValidationError(message="Page metaDescription must be a string")
    hero = body.get("hero", {})
    sections = body.get("sections", [])
    if not isinstance(hero, dict) or not isinstance(sections, list):
        raise ValidationError(message="Page 'hero' must be an object and 'sections' a list")

    bdata = page_repo.find_by_slug(slug, published_only=False)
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
