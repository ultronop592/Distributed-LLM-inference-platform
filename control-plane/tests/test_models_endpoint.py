import pytest

from app import main

ADMIN = {"Authorization": "Bearer test-admin"}
WORKER_AUTH = {"Authorization": "Bearer test-worker"}


@pytest.fixture(autouse=True)
def worker_token(monkeypatch):
    monkeypatch.setenv("WORKER_TOKEN", "test-worker")


def make_key(client):
    return client.post("/api/keys", headers=ADMIN, json={"name": "t"}).json()["key"]


def test_models_endpoint_requires_api_key(client):
    assert client.get("/v1/models").status_code == 401
    assert client.get("/v1/models", headers={"Authorization": "Bearer invalid"}).status_code == 401


def test_models_endpoint_lists_connected_worker_models_and_auto(client, monkeypatch):
    monkeypatch.setattr(main, "AUTO_SMALL_MODEL", "")
    monkeypatch.setattr(main, "AUTO_LARGE_MODEL", "")
    key = make_key(client)
    headers = {"Authorization": f"Bearer {key}"}

    empty = client.get("/v1/models", headers=headers)
    assert empty.status_code == 200
    assert empty.json() == {"object": "list", "data": []}

    with client.websocket_connect("/workers/connect", headers=WORKER_AUTH) as ws:
        ws.send_json(
            {
                "type": "hello",
                "worker_name": "w1",
                "models": ["model-b", "model-a"],
                "max_concurrency": 2,
                "agent_version": "test",
            }
        )
        ws.receive_json()

        listed = client.get("/v1/models", headers=headers)
        assert listed.status_code == 200
        assert listed.json() == {
            "object": "list",
            "data": [
                {"id": "model-a", "object": "model", "owned_by": "cloudscale"},
                {"id": "model-b", "object": "model", "owned_by": "cloudscale"},
            ],
        }

        monkeypatch.setattr(main, "AUTO_SMALL_MODEL", "model-a")
        with_auto = client.get("/v1/models", headers=headers)
        assert [item["id"] for item in with_auto.json()["data"]] == ["auto", "model-a", "model-b"]
