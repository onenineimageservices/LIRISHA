"""
Security guard tests: admin-only mutations, privilege escalation, CORS
allowlist, payload limits, defensive parsing, login rate limiting.
These run without a database (guards/validation fire before DB access, and
DB-offline reads must surface as 503, not fabricated empty data).
"""
from unittest.mock import patch

import pytest

from app.utils.security import create_access_token
from app.utils.rate_limit import reset_all


def _token(client, role="admin", subject=1):
    return create_access_token(
        subject=subject,
        secret_key=client.application.config.get("JWT_SECRET_KEY"),
        additional_claims={"email": f"{role}@example.com", "role": role},
    )


def _auth(token):
    return {"Authorization": f"Bearer {token}"}


MUTATING_ROUTES = [
    ("PUT", "/api/v1/pages/home"),
    ("POST", "/api/v1/services"),
    ("PUT", "/api/v1/services/reorder"),
    ("PUT", "/api/v1/services/some-service"),
    ("DELETE", "/api/v1/services/some-service"),
    ("POST", "/api/v1/gallery"),
    ("PUT", "/api/v1/gallery/reorder"),
    ("PUT", "/api/v1/gallery/tab-1"),
    ("DELETE", "/api/v1/gallery/tab-1"),
    ("POST", "/api/v1/resources"),
    ("PUT", "/api/v1/resources/res-1"),
    ("DELETE", "/api/v1/resources/res-1"),
    ("POST", "/api/v1/resources/testimonials"),
    ("PUT", "/api/v1/resources/testimonials/t-1"),
    ("DELETE", "/api/v1/resources/testimonials/t-1"),
    ("PUT", "/api/v1/settings"),
    ("PUT", "/api/v1/settings/site_name"),
    ("GET", "/api/v1/dropbox/browse"),
    ("GET", "/api/v1/dropbox/folders"),
    ("GET", "/api/v1/dropbox/subfolders"),
    ("GET", "/api/v1/dropbox/link?path=/x.jpg"),
    ("POST", "/api/v1/dropbox/upload"),
    ("POST", "/api/v1/dropbox/folders/create"),
    ("DELETE", "/api/v1/dropbox/items?path=/x.jpg"),
    ("POST", "/api/v1/dropbox/cache/invalidate"),
    ("GET", "/api/v1/dropbox/cache/status"),
    ("GET", "/api/v1/users"),
    ("GET", "/api/v1/logs"),
    ("GET", "/api/v1/logs/1"),
]


@pytest.mark.parametrize("method,url", MUTATING_ROUTES)
def test_admin_routes_reject_anonymous(client, method, url):
    response = client.open(url, method=method, json={})
    assert response.status_code == 401, (method, url, response.status_code)


@pytest.mark.parametrize("method,url", MUTATING_ROUTES)
def test_admin_routes_reject_non_admin(client, method, url):
    response = client.open(url, method=method, json={}, headers=_auth(_token(client, "user", 2)))
    assert response.status_code == 403, (method, url, response.status_code)


def test_admin_passes_guard_then_validation(client):
    # Admin + invalid body -> 422 (guard passed), anonymous -> 401.
    response = client.post("/api/v1/services", json={}, headers=_auth(_token(client)))
    assert response.status_code == 422
    response = client.post("/api/v1/resources/testimonials", json={}, headers=_auth(_token(client)))
    assert response.status_code == 422


@pytest.mark.parametrize("url", [
    "/api/v1/services?include_hidden=1",
    "/api/v1/services/real-estate?include_hidden=1",
    "/api/v1/pages?include_unpublished=1",
    "/api/v1/pages/about-us?include_unpublished=1",
    "/api/v1/resources?include_unpublished=1",
    "/api/v1/resources/testimonials?include_hidden=1",
    "/api/v1/gallery?include_hidden=1",
    "/api/v1/settings/api_secret_key",
])
def test_hidden_unpublished_sensitive_reads_are_admin_only(client, url):
    assert client.get(url).status_code == 401
    assert client.get(url, headers=_auth(_token(client, "user", 2))).status_code == 403


def test_public_get_not_blocked_by_auth(client):
    # No DB in tests: public GET must fail as 503 (DB unavailable),
    # never 401 and never fabricated empty data.
    response = client.get("/api/v1/services?fresh=1")
    assert response.status_code == 503
    assert response.get_json()["error"]["code"] == "DATABASE_ERROR"


@patch("app.routes.users.UserService")
def test_user_can_view_self_but_not_others(mock_service, client):
    mock_service.return_value.get_user_by_id.return_value = {"id": 2, "email": "u@example.com"}
    token = _token(client, "user", 2)
    assert client.get("/api/v1/users/2", headers=_auth(token)).status_code == 200
    assert client.get("/api/v1/users/3", headers=_auth(token)).status_code == 403
    assert client.get("/api/v1/users/2").status_code == 401


@patch("app.routes.users.UserService")
def test_self_update_strips_role_and_is_active(mock_service, client):
    mock_service.return_value.get_user_by_id.return_value = {"id": 2, "email": "u@example.com"}
    mock_service.return_value.update_user.return_value = {"id": 2, "email": "u@example.com"}
    token = _token(client, "user", 2)
    response = client.put(
        "/api/v1/users/2",
        json={"first_name": "New", "role": "admin", "is_active": False},
        headers=_auth(token),
    )
    assert response.status_code == 200
    update_data = mock_service.return_value.update_user.call_args[0][1]
    assert "role" not in update_data
    assert "is_active" not in update_data


@patch("app.routes.auth.UserService")
def test_me_update_strips_role_and_is_active(mock_service, client):
    mock_service.return_value.get_user_by_id.return_value = {"id": 2, "email": "u@example.com"}
    mock_service.return_value.update_user.return_value = {"id": 2, "email": "u@example.com"}
    token = _token(client, "user", 2)
    response = client.put(
        "/api/v1/auth/me",
        json={"role": "admin", "is_active": False},
        headers=_auth(token),
    )
    assert response.status_code == 200
    update_data = mock_service.return_value.update_user.call_args[0][1]
    assert "role" not in update_data
    assert "is_active" not in update_data


def test_role_allowlist_on_create(client):
    response = client.post(
        "/api/v1/users",
        json={
            "email": "x@example.com",
            "password": "Password123!",
            "first_name": "X",
            "last_name": "Y",
            "role": "superadmin",
        },
        headers=_auth(_token(client)),
    )
    assert response.status_code == 422


def test_cors_allowlist_only(client):
    allowed = client.get(
        "/api/v1/health", headers={"Origin": "https://www.onenineimageservices.com"}
    )
    assert allowed.headers.get("Access-Control-Allow-Origin") == (
        "https://www.onenineimageservices.com"
    )
    evil = client.get("/api/v1/health", headers={"Origin": "https://evil.example.com"})
    assert evil.headers.get("Access-Control-Allow-Origin") is None
    preflight = client.open(
        "/api/v1/services",
        method="OPTIONS",
        headers={
            "Origin": "https://evil.example.com",
            "Access-Control-Request-Method": "PUT",
        },
    )
    assert preflight.headers.get("Access-Control-Allow-Origin") is None


def test_payload_too_large_413(client):
    client.application.config["MAX_CONTENT_LENGTH"] = 64
    response = client.post(
        "/api/v1/auth/login",
        data='{"email": "a@b.com", "password": "' + "x" * 200 + '"}',
        content_type="application/json",
    )
    assert response.status_code == 413
    assert response.get_json()["error"]["code"] == "PAYLOAD_TOO_LARGE"


def test_malformed_json_and_bad_int_are_422_not_500(client):
    response = client.post(
        "/api/v1/auth/login", data="{not json", content_type="application/json"
    )
    assert response.status_code == 422
    response = client.post("/api/v1/auth/login", json=["not", "an", "object"])
    assert response.status_code == 422
    response = client.get(
        "/api/v1/users?page=abc", headers=_auth(_token(client))
    )
    assert response.status_code == 422


@patch("app.routes.auth.AuthService")
def test_login_rate_limit(mock_service, client):
    from app.errors.exceptions import AuthenticationError

    reset_all()
    client.application.config["LOGIN_RATE_LIMIT_ENABLED"] = True
    client.application.config["LOGIN_RATE_LIMIT_MAX_FAILURES"] = 3
    mock_service.return_value.authenticate_user.side_effect = AuthenticationError(
        message="Invalid email or password"
    )
    payload = {"email": "victim@example.com", "password": "wrong-password"}
    for _ in range(3):
        assert client.post("/api/v1/auth/login", json=payload).status_code == 401
    response = client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 429
    reset_all()


def test_database_error_is_generic_503(client):
    from app.errors.exceptions import DatabaseError

    err = DatabaseError(message="SELECT * FROM users; password_hash leaked")
    assert err.status_code == 503
    assert "SELECT" not in err.message
    assert "password" not in err.message
