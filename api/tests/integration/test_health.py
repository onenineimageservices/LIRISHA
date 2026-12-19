"""
Integration test for health check endpoint.
"""
from contextlib import contextmanager
from unittest.mock import MagicMock, patch


def _healthy_cursor(commit=True):
    @contextmanager
    def _ctx():
        yield MagicMock()
    return _ctx()


def _unhealthy_cursor(commit=True):
    raise RuntimeError("database offline")


@patch("app.routes.health.get_db_cursor", side_effect=_healthy_cursor)
def test_health_check_endpoint(mock_cursor, client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200

    data = response.get_json()
    assert data["success"] is True
    assert data["data"]["status"] == "online"
    assert data["data"]["database"] == "healthy"


@patch("app.routes.health.get_db_cursor", side_effect=_unhealthy_cursor)
def test_health_check_db_unhealthy_returns_503(mock_cursor, client):
    response = client.get("/api/v1/health")
    assert response.status_code == 503
    data = response.get_json()
    assert data["data"]["database"] == "unhealthy"
