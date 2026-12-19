"""
Strict Fresh-Data Validator (Backend).
Canonical server-side mirror of web/lib/strict/freshDataValidator.ts.
Ensures legacy / old data (SmartPHOTOeditors, old phones, old emails, old addresses,
SPE assets, mojibake, deprecated footer keys) can never be stored or returned by the API.
"""
from __future__ import annotations

import json
import re
from typing import Any, Dict, List, Tuple

CANONICAL_BRAND_NAME = "One Nine Image Services"
CANONICAL_EMAIL = "info@onenineimageservices.com"
CANONICAL_PHONE = "+91 7719191992"
CANONICAL_HQ = {
    "id": "loc-india",
    "title": "INDIA",
    "address": "No 9, 1st Floor, KVN Complex, NRI Layout Main Road, Ramamurthy Nagar, Bangalore - 560016",
    "countryCode": "IN",
    "phone": CANONICAL_PHONE,
}

DEPRECATED_SETTING_KEYS = {
    "footer_address_usa",
    "footer_address_usa_title",
    "footer_address_india",
    "footer_address_india_title",
    "footer_address_philippines",
    "footer_address_philippines_title",
}

LEGACY_PHONE_DIGITS = {
    "8556956028",
    "18556956028",
    "8559240830",
    "18559240830",
    "8557291549",
    "18557291549",
}

LEGACY_RULES: List[Tuple[str, re.Pattern[str], str]] = [
    (
        "legacy_brand_smartphoto",
        re.compile(
            r"(?:\b(?:SmartPHOTOeditors|SmartPhotoEditors|Smart\s*Photo\s*Editors|Smart\s*Photo\s*Edits|smartphotoediting)\b|Smart%20Photo%20Edits)",
            re.IGNORECASE,
        ),
        "Legacy brand name",
    ),
    (
        "legacy_brand_spe_acronym",
        re.compile(r"\(SPE\)|\bSPE\s+(?:provides|deployed|set\s+up|is\s+a)\b", re.IGNORECASE),
        "Legacy SPE acronym",
    ),
    (
        "legacy_brand_boilerplate",
        re.compile(r"Production\s+Boilerplate\s+Template", re.IGNORECASE),
        "Boilerplate footer text",
    ),
    (
        "legacy_brand_lirisha_display",
        re.compile(r"\bLIRISHA\b", re.IGNORECASE),
        "Legacy LIRISHA brand name",
    ),
    (
        "legacy_domain",
        re.compile(r"(?:smartphotoeditors\.com|smartphoto\.com|nitrocdn\.com|imageeditingagency\.com)", re.IGNORECASE),
        "Legacy domain",
    ),
    (
        "legacy_email",
        re.compile(
            r"\b(?:info\*+@smartphotoeditors\.com|info@smartphotoeditors\.com|sales@smartphotoeditors\.com|info@imageeditingagency\.com|admin@lirisha\.com)\b",
            re.IGNORECASE,
        ),
        "Legacy email address",
    ),
    (
        "legacy_phone_formatted",
        re.compile(
            r"(?:\+?1[-\s.]?)?855[-\s.]?(?:695[-\s.]?6028|924[-\s.]?0830|729[-\s.]?1549)",
            re.IGNORECASE,
        ),
        "Legacy phone number",
    ),
    (
        "legacy_address_usa",
        re.compile(r"(?:116\s+Village\s+Blvd|Princeton,\s*NJ\s*08540|\b08540\b)", re.IGNORECASE),
        "Legacy USA address",
    ),
    (
        "legacy_address_bangalore_old",
        re.compile(r"(?:Dodda\s+Banaswadi|Banaswadi\s+Main\s+Road|560\s*043)", re.IGNORECASE),
        "Legacy Banaswadi address",
    ),
    (
        "legacy_address_philippines",
        re.compile(
            r"(?:Aeon\s+Towers|J\.?P\.?\s*Laurel\s+Avenue|Bajada,\s*Davao|Davao\s+City\s*8000|Davao\s+8000)",
            re.IGNORECASE,
        ),
        "Legacy Philippines address",
    ),
    (
        "legacy_asset_logo",
        re.compile(r"(?:SPE-logo|SPE_Showreel|camera-logo|lirisha-logo|/images/lirisha)", re.IGNORECASE),
        "Legacy logo asset",
    ),
    (
        "legacy_metric_200_editors",
        re.compile(
            r"(?:over\s+200\s+professional\s+editors|200\+\s*(?:professional\s+)?(?:editors|artists|retouchers))",
            re.IGNORECASE,
        ),
        "Legacy 200+ editors claim",
    ),
    (
        "legacy_metric_since_2010",
        re.compile(r"\bsince\s+2010\b", re.IGNORECASE),
        "Legacy since 2010 claim",
    ),
    (
        "legacy_mojibake_copyright",
        re.compile(r"Â©"),
        "Corrupted copyright encoding",
    ),
]


def _is_legacy_phone(val: str) -> bool:
    digits = re.sub(r"\D", "", val or "")
    return digits in LEGACY_PHONE_DIGITS


def find_legacy_violations(value: str, field: str = "") -> List[Dict[str, str]]:
    """Returns a list of legacy-data violations detected in a string value."""
    if not isinstance(value, str) or not value:
        return []
    violations: List[Dict[str, str]] = []
    for rule_id, pattern, label in LEGACY_RULES:
        m = pattern.search(value)
        if m:
            violations.append(
                {
                    "field": field,
                    "rule": rule_id,
                    "label": label,
                    "match": m.group(0),
                }
            )
    if field and re.search(r"phone|tel|whatsapp", field, re.IGNORECASE) and _is_legacy_phone(value):
        if not any(v["rule"].startswith("legacy_phone") for v in violations):
            violations.append(
                {
                    "field": field,
                    "rule": "legacy_phone_digits",
                    "label": "Legacy phone number",
                    "match": value,
                }
            )
    return violations


def validate_settings_payload(items: Dict[str, Any]) -> List[Dict[str, str]]:
    """Validates an incoming PUT/POST settings payload and returns all legacy violations."""
    violations: List[Dict[str, str]] = []
    for key, raw in items.items():
        if key in DEPRECATED_SETTING_KEYS:
            continue
        val_str = str(raw.get("value", "")) if isinstance(raw, dict) else str(raw or "")
        violations.extend(find_legacy_violations(val_str, key))
    return violations


def sanitize_locations_json(raw_json: str) -> str:
    """Filters out any legacy office addresses from footer_locations_json."""
    try:
        parsed = json.loads(raw_json) if raw_json else []
    except (TypeError, ValueError):
        return json.dumps([CANONICAL_HQ])

    if not isinstance(parsed, list):
        return json.dumps([CANONICAL_HQ])

    clean = []
    for loc in parsed:
        if not isinstance(loc, dict):
            continue
        title = str(loc.get("title", "")).strip()
        address = str(loc.get("address", "")).strip()
        if not title or not address:
            continue
        if title.lower() in {"usa", "united states", "philippines"}:
            continue
        if find_legacy_violations(title, "location.title") or find_legacy_violations(
            address, "location.address"
        ):
            continue
        clean.append(loc)

    return json.dumps(clean if clean else [CANONICAL_HQ])


def sanitize_setting_value(key: str, value: str) -> str:
    """Sanitizes a single setting value before returning it to website clients."""
    trimmed = (value or "").strip()

    if key == "footer_locations_json":
        return sanitize_locations_json(trimmed)

    if key in {"contact_phone", "contact_whatsapp"}:
        if not trimmed or _is_legacy_phone(trimmed) or find_legacy_violations(trimmed, key):
            return CANONICAL_PHONE
        return trimmed

    if key == "contact_email":
        if not trimmed or find_legacy_violations(trimmed, key):
            return CANONICAL_EMAIL
        return trimmed

    if key == "site_name":
        if not trimmed or find_legacy_violations(trimmed, key):
            return CANONICAL_BRAND_NAME
        return trimmed

    if key == "site_logo":
        if not trimmed or find_legacy_violations(trimmed, key):
            return "/images/onenine-logo-dark.png"
        return trimmed

    if key == "site_footer_logo":
        if not trimmed or find_legacy_violations(trimmed, key):
            return "/images/logo-white.png"
        return trimmed

    if find_legacy_violations(trimmed, key):
        return ""

    return value


def sanitize_settings_map(settings: Dict[str, Any]) -> Dict[str, Any]:
    """Strips deprecated legacy keys and replaces any legacy values with canonical defaults."""
    clean: Dict[str, Any] = {}
    for key, entry in settings.items():
        if key in DEPRECATED_SETTING_KEYS:
            continue
        if isinstance(entry, dict):
            raw_val = str(entry.get("value") or "")
            sanitized_val = sanitize_setting_value(key, raw_val)
            if sanitized_val == "" and raw_val.strip() != "":
                # Drop completely if it was purely legacy data
                continue
            clean[key] = {**entry, "value": sanitized_val}
        else:
            clean[key] = entry

    # Always guarantee canonical core fields exist
    clean.setdefault("site_name", {"value": CANONICAL_BRAND_NAME, "metadata": {}})
    clean.setdefault("contact_email", {"value": CANONICAL_EMAIL, "metadata": {}})
    clean.setdefault("contact_phone", {"value": CANONICAL_PHONE, "metadata": {}})
    clean.setdefault("site_logo", {"value": "/images/onenine-logo-dark.png", "metadata": {}})
    clean.setdefault("site_footer_logo", {"value": "/images/logo-white.png", "metadata": {}})
    clean.setdefault(
        "footer_locations_json",
        {"value": json.dumps([CANONICAL_HQ]), "metadata": {}},
    )
    return clean
