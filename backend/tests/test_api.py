import pytest
from fastapi.testclient import TestClient

from app.core.deps import get_current_user
from app.main import app


@pytest.fixture
def client():
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_root(client):
    assert client.get("/").json()["docs"] == "/docs"


@pytest.mark.parametrize("path", ["/api/history", "/api/analytics/summary", "/api/settings"])
def test_protected_routes_need_a_token(client, path):
    assert client.get(path).status_code == 401
    assert client.get(path, headers={"Authorization": "Bearer forged"}).status_code == 401


def test_requests_are_validated(client):
    app.dependency_overrides[get_current_user] = lambda: {"id": "u1"}
    assert client.post("/api/coding/run", json={"code": "", "mode": "analyze"}).status_code == 422
    assert client.post("/api/coding/run", json={"code": "x", "mode": "hack"}).status_code == 422
    assert client.post("/api/auth/signup",
                       json={"name": "A", "email": "bad", "password": "1"}).status_code == 422


def test_compare_shows_a_line_diff(client):
    app.dependency_overrides[get_current_user] = lambda: {"id": "u1"}
    body = client.post("/api/history/compare", json={"old": "a\nb\n", "new": "a\nc\n"}).json()
    assert [(line["type"], line["text"]) for line in body["lines"]] == [
        ("same", "a"), ("removed", "b"), ("added", "c")]
    assert 0 < body["similarity"] < 100
