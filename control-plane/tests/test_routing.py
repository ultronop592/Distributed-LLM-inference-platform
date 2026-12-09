import json
import time
from concurrent.futures import ThreadPoolExecutor

import pytest

from app import main
from app.workers import Worker, WorkerRegistry

ADMIN = {"Authorization": "Bearer test-admin"}
WORKER_AUTH = {"Authorization": "Bearer test-worker"}
CHAT = {"model": "m", "messages": [{"role": "user", "content": "hi"}]}
ANSWER = json.dumps(
    {
        "choices": [{"message": {"content": "hi"}}],
        "usage": {"prompt_tokens": 1, "completion_tokens": 1},
    }
)


@pytest.fixture(autouse=True)
def worker_token(monkeypatch):
    monkeypatch.setenv("WORKER_TOKEN", "test-worker")


def make_key(client):
    return client.post("/api/keys", headers=ADMIN, json={"name": "t"}).json()["key"]


def auth(key):
    return {"Authorization": f"Bearer {key}"}


def hello(ws, max_concurrency):
    ws.send_json(
        {
            "type": "hello",
            "worker_name": "w1",
            "models": ["m"],
            "max_concurrency": max_concurrency,
            "agent_version": "test",
        }
    )
    return ws.receive_json()


def answer(ws, request):
    request_id = request["request_id"]
    ws.send_json({"type": "response_start", "request_id": request_id, "status": 200})
    ws.send_json({"type": "response_chunk", "request_id": request_id, "data": ANSWER})
    ws.send_json({"type": "response_end", "request_id": request_id})


def test_picker_prefers_lowest_share_of_capacity():
    registry = WorkerRegistry()
    small = Worker("small", ["m"], 4, None)
    large = Worker("large", ["m"], 8, None)
    small.inflight = {"a": None, "b": None}
    large.inflight = {"c": None, "d": None, "e": None}
    registry.add(small)
    registry.add(large)
    assert registry.pick("m") is large


def test_picker_skips_full_workers_but_still_serves_the_model():
    registry = WorkerRegistry()
    full = Worker("full", ["m"], 1, None)
    full.inflight = {"x": None}
    registry.add(full)
    assert registry.pick("m") is None
    assert registry.serves("m") is True
    assert registry.serves("other") is False


def test_full_worker_returns_503_with_retry_after(client, monkeypatch):
    monkeypatch.setattr(main, "QUEUE_TIMEOUT", 0.2)
    key = make_key(client)
    pool = ThreadPoolExecutor(max_workers=1)
    with client.websocket_connect("/workers/connect", headers=WORKER_AUTH) as ws:
        hello(ws, 1)
        first = pool.submit(client.post, "/v1/chat/completions", headers=auth(key), json=CHAT)
        request = ws.receive_json()
        second = client.post("/v1/chat/completions", headers=auth(key), json=CHAT)
        assert second.status_code == 503
        assert second.headers["retry-after"] == "1"
        answer(ws, request)
        assert first.result(timeout=5).status_code == 200
    pool.shutdown()


def test_request_waits_for_a_free_slot(client, monkeypatch):
    monkeypatch.setattr(main, "QUEUE_TIMEOUT", 5)
    key = make_key(client)
    pool = ThreadPoolExecutor(max_workers=2)
    with client.websocket_connect("/workers/connect", headers=WORKER_AUTH) as ws:
        hello(ws, 1)
        first = pool.submit(client.post, "/v1/chat/completions", headers=auth(key), json=CHAT)
        first_request = ws.receive_json()
        second = pool.submit(client.post, "/v1/chat/completions", headers=auth(key), json=CHAT)
        time.sleep(0.3)
        answer(ws, first_request)
        second_request = ws.receive_json()
        answer(ws, second_request)
        assert first.result(timeout=5).status_code == 200
        assert second.result(timeout=5).status_code == 200
    pool.shutdown()


def test_full_queue_rejects_immediately(client, monkeypatch):
    monkeypatch.setattr(main, "QUEUE_TIMEOUT", 5)
    monkeypatch.setattr(main, "MAX_QUEUE", 0)
    key = make_key(client)
    pool = ThreadPoolExecutor(max_workers=1)
    with client.websocket_connect("/workers/connect", headers=WORKER_AUTH) as ws:
        hello(ws, 1)
        first = pool.submit(client.post, "/v1/chat/completions", headers=auth(key), json=CHAT)
        request = ws.receive_json()
        started = time.monotonic()
        second = client.post("/v1/chat/completions", headers=auth(key), json=CHAT)
        assert second.status_code == 503
        assert time.monotonic() - started < 2
        answer(ws, request)
        assert first.result(timeout=5).status_code == 200
    pool.shutdown()
