"""
Site Settings Blueprint.
Provides dynamic REST endpoints for website branding, logos, favicons, contact details, and top page icons.
"""
import json
import re

from flask import Blueprint, request
from app.repositories.settings_repository import SettingsRepository
from app.utils.response import success_response
from app.utils.audit import record_audit_log
from app.utils.cache import cache_get, cache_set, cache_invalidate_prefix
from app.utils.fresh_data_validator import (
    find_legacy_violations,
    sanitize_setting_value,
    sanitize_settings_map,
    validate_settings_payload,
)
from app.errors.exceptions import ValidationError
from app.middleware.auth_middleware import admin_required, require_admin, is_admin_request
from app.utils.request_parsing import get_json_body

settings_bp = Blueprint("settings", __name__)
settings_repo = SettingsRepository()
_PUBLIC_CACHE_HEADER = "no-cache, must-revalidate"

# Settings whose key looks sensitive are admin-only. The public site reads
# GET /settings unauthenticated for branding/contact content, so the public
# response contains every non-sensitive setting; the full map (including
# sensitive-named keys) requires an admin token.
_SENSITIVE_KEY_RE = re.compile(
    r"(secret|password|passwd|token|api[_-]?key|private|credential)", re.IGNORECASE
)


def _is_sensitive_key(key: str) -> bool:
    return bool(_SENSITIVE_KEY_RE.search(key or ""))


def _public_settings(settings):
    if is_admin_request():
        return settings
    return {k: v for k, v in settings.items() if not _is_sensitive_key(k)}


@settings_bp.route("", methods=["GET"])
def get_all_settings():
    """
    GET /api/v1/settings
    Returns all site settings (logo, favicon, contact info, branding).
    """
    if request.args.get("fresh") != "1":
        cached = cache_get("settings:all")
        if cached is not None:
            return success_response(
                data=_public_settings(sanitize_settings_map(cached)),
                message="Settings retrieved successfully",
                cache_control=_PUBLIC_CACHE_HEADER,
            )

    settings = sanitize_settings_map(settings_repo.get_all())
    if settings:
        cache_set("settings:all", settings, ttl_seconds=300.0)
    return success_response(data=_public_settings(settings), message="Settings retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)


@settings_bp.route("/<key>", methods=["GET"])
def get_setting_by_key(key: str):
    """
    GET /api/v1/settings/<key>
    Returns setting for a specific key. Sensitive-named keys are admin-only.
    """
    if _is_sensitive_key(key):
        require_admin()
    cache_key = f"settings:key:{key}"
    if request.args.get("fresh") != "1":
        cached = cache_get(cache_key)
        if cached is not None:
            return success_response(
                data={**cached, "value": sanitize_setting_value(key, str(cached.get("value") or ""))},
                message="Setting retrieved successfully",
                cache_control=_PUBLIC_CACHE_HEADER,
            )

    setting = settings_repo.get_by_key(key)
    if not setting:
        return success_response(data={"key": key, "value": sanitize_setting_value(key, "")}, message="Setting not set")
    sanitized = {**setting, "value": sanitize_setting_value(key, str(setting.get("value") or ""))}
    cache_set(cache_key, sanitized, ttl_seconds=300.0)
    return success_response(data=sanitized, message="Setting retrieved successfully", cache_control=_PUBLIC_CACHE_HEADER)


@settings_bp.route("", methods=["PUT", "POST"])
@admin_required
def update_settings():
    """
    PUT /api/v1/settings
    Bulk updates or single updates site settings.
    Accepts JSON: { "key": "value", ... } or { "settings": { ... } }
    """
    body = get_json_body()
    items = body.get("settings", body)
    if not isinstance(items, dict):
        raise ValidationError(message="Settings payload must be a JSON object")

    violations = validate_settings_payload(items)
    if violations:
        details = "; ".join(f"{v['field']}: {v['label']} (\"{v['match']}\")" for v in violations[:5])
        raise ValidationError(message=f"Rejected legacy/old data in settings: {details}")

    bdata = settings_repo.get_all()
    updated = sanitize_settings_map(settings_repo.bulk_upsert(items))
    cache_invalidate_prefix("settings:")
    changed_keys = list(items.keys())
    before_subset = {k: bdata.get(k) for k in changed_keys if k in bdata}
    after_subset = {k: updated.get(k) for k in changed_keys if k in updated}
    record_audit_log(
        entity_type="setting",
        entity_id=", ".join(changed_keys)[:250] or "bulk_settings",
        action="BULK_UPDATE",
        bdata=before_subset,
        adata=after_subset,
        summary=f"Updated {len(changed_keys)} site setting(s): {', '.join(changed_keys[:6])}{'...' if len(changed_keys) > 6 else ''}",
    )
    return success_response(data=updated, message="Settings updated successfully")


@settings_bp.route("/<key>", methods=["PUT", "POST"])
@admin_required
def update_single_setting(key: str):
    """
    PUT /api/v1/settings/<key>
    Updates a single setting.
    """
    body = get_json_body()
    value = body.get("value", "")
    if isinstance(value, (dict, list)):
        value = json.dumps(value)
    elif value is None:
        value = ""
    elif not isinstance(value, str):
        value = str(value)
    metadata = body.get("metadata", {})
    if not isinstance(metadata, dict):
        raise ValidationError(message="Setting 'metadata' must be a JSON object")
    violations = find_legacy_violations(str(value or ""), key)
    if violations:
        details = "; ".join(f"{v['field']}: {v['label']} (\"{v['match']}\")" for v in violations[:5])
        raise ValidationError(message=f"Rejected legacy/old data for setting '{key}': {details}")
    bdata = settings_repo.get_by_key(key)
    setting = settings_repo.upsert(key=key, value=value, metadata=metadata)
    cache_invalidate_prefix("settings:")
    record_audit_log(
        entity_type="setting",
        entity_id=key,
        action="UPDATE" if bdata else "CREATE",
        bdata=bdata,
        adata=setting,
        summary=f"{'Updated' if bdata else 'Created'} site setting '{key}'",
    )
    return success_response(data=setting, message=f"Setting '{key}' updated successfully")
