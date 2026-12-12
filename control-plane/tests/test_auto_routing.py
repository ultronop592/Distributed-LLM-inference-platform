import json
from concurrent.futures import ThreadPoolExecutor

import pytest

from app import main

ADMIN = {"Authorization": "Bearer test-admin"}
WORKER_AUTH = {"Authorization": "Bearer test-worker"}


@pytest.fixture(autouse=True)
def worker_token(monkeypatch):
    monkeypatch.setenv("WORKER_TOKEN", "test-worker")


def make_key(client):
    return client.post("/api/keys", headers=ADMIN, json={"name": "t"}).json()["key"]


def auth(key):
    return {"Authorization": f"Bearer {key}"}


def hello(ws, name, model):
    ws.send_json(
        {
            "type": "hello",
            "worker_name": name,
            "models": [model],
            "max_concurrency": 2,
            "agent_version": "test",
        }
    )
    return ws.receive_json()


def answer(ws, request):
    request_id = request["request_id"]
    payload = json.dumps(
        {
            "choices": [{"message": {"content": "ok"}}],
            "usage": {"prompt_tokens": 1, "completion_tokens": 1},
        }
    )
    ws.send_json({"type": "response_start", "request_id": request_id, "status": 200})
    ws.send_json({"type": "response_chunk", "request_id": request_id, "data": payload})
    ws.send_json({"type": "response_end", "request_id": request_id})


def test_auto_routing_unconfigured_returns_400(client, monkeypatch):
    monkeypatch.setattr(main, "AUTO_SMALL_MODEL", "")
    monkeypatch.setattr(main, "AUTO_LARGE_MODEL", "")
    key = make_key(client)
    response = client.post(
        "/v1/chat/completions",
        headers=auth(key),
        json={"model": "auto", "messages": [{"role": "user", "content": "hi"}]},
    )
    assert response.status_code == 400


def test_auto_routing_routes_short_and_long_prompts(client, monkeypatch):
    monkeypatch.setattr(main, "AUTO_SMALL_MODEL", "small-m")
    monkeypatch.setattr(main, "AUTO_LARGE_MODEL", "large-m")
    monkeypatch.setattr(main, "AUTO_THRESHOLD_CHARS", 10)
    key = make_key(client)
    pool = ThreadPoolExecutor(max_workers=2)

    with (
        client.websocket_connect("/workers/connect", headers=WORKER_AUTH) as ws_small,
        client.websocket_connect("/workers/connect", headers=WORKER_AUTH) as ws_large,
    ):
        hello(ws_small, "w-small", "small-m")
        hello(ws_large, "w-large", "large-m")

        short_future = pool.submit(
            client.post,
            "/v1/chat/completions",
            headers=auth(key),
            json={"model": "auto", "messages": [{"role": "user", "content": "hi"}]},
        )
        short_req = ws_small.receive_json()
        assert short_req["body"]["model"] == "small-m"
        answer(ws_small, short_req)
        assert short_future.result(timeout=5).status_code == 200

        long_future = pool.submit(
            client.post,
            "/v1/chat/completions",
            headers=auth(key),
            json={
                "model": "auto",
                "messages": [{"role": "user", "content": [{"type": "text", "text": "x" * 20}]}],
            },
        )
        long_req = ws_large.receive_json()
        assert long_req["body"]["model"] == "large-m"
        answer(ws_large, long_req)
        assert long_future.result(timeout=5).status_code == 200

    pool.shutdown()
