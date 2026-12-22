"""Geo gate: pricing hidden for India, shown outside / unknown."""
from app.utils.geo import (
    country_from_headers,
    normalize_country,
    should_show_pricing,
)


def test_india_hides_pricing():
    assert should_show_pricing("IN") is False
    assert should_show_pricing("in") is False


def test_outside_and_unknown_show_pricing():
    assert should_show_pricing("US") is True
    assert should_show_pricing("GB") is True
    assert should_show_pricing(None) is True
    assert should_show_pricing("XX") is True


def test_country_only_from_platform_headers():
    assert country_from_headers({"CF-IPCountry": "IN"}) == "IN"
    assert country_from_headers({"X-Vercel-IP-Country": "US"}) == "US"
    assert country_from_headers({"CF-IPCountry": "XX"}) is None
    # Browser-supplied values are not platform headers.
    assert country_from_headers({"X-Geo-Country": "US"}) is None
    assert normalize_country("IND") is None
    assert normalize_country("") is None


def test_pricing_api_hidden_for_india_public(client):
    res = client.get(
        "/api/v1/pages/pricing", headers={"CF-IPCountry": "IN"}
    )
    assert res.status_code == 404


def test_pricing_api_not_geo_blocked_outside_india(client):
    # Outside India the geo gate must not 404. With the test DB offline
    # the route surfaces 503 (DB unavailable), which proves the request
    # passed the geo gate and reached the data layer.
    res = client.get(
        "/api/v1/pages/pricing", headers={"CF-IPCountry": "US"}
    )
    assert res.status_code != 404


def test_pricing_api_admin_exempt_in_india(client):
    # Authenticated admin from India is never geo-blocked (pricing editor).
    from app.utils.security import create_access_token

    token = create_access_token(
        subject=1,
        secret_key=client.application.config.get("JWT_SECRET_KEY"),
        additional_claims={"email": "admin@example.com", "role": "admin"},
    )
    res = client.get(
        "/api/v1/pages/pricing",
        headers={
            "CF-IPCountry": "IN",
            "Authorization": f"Bearer {token}",
        },
    )
    assert res.status_code != 404


def test_pricing_api_bad_token_still_hidden_in_india(client):
    res = client.get(
        "/api/v1/pages/pricing",
        headers={"CF-IPCountry": "IN", "Authorization": "Bearer junk"},
    )
    assert res.status_code == 404
