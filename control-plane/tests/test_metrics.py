import pytest

ADMIN = {"Authorization": "Bearer test-admin"}
WORKER_AUTH = {"Authorization": "Bearer test-worker"}
METRICS_AUTH = {"Authorization": "Bearer test-metrics"}
CHAT = {"model": "m", "messages": [{"role": "user", "content": "hi"}]}


@pytest.fixture(autouse=True)
def tokens(monkeypatch):
    monkeypatch.setenv("METRICS_TOKEN", "test-metrics")
    monkeypatch.setenv("WORKER_TOKEN", "test-worker")


def scrape(client):
    return client.get("/metrics", headers=METRICS_AUTH)


def test_metrics_require_the_metrics_token(client):
    assert client.get("/metrics").status_code == 401
    assert client.get("/metrics", headers={"Authorization": "Bearer wrong"}).status_code == 401
    assert client.get("/metrics", headers=ADMIN).status_code == 401
    assert scrape(client).status_code == 200


def test_metrics_not_configured_is_503(client, monkeypatch):
    monkeypatch.delenv("METRICS_TOKEN")
    assert scrape(client).status_code == 503


def test_metrics_report_requests_tokens_and_workers(client):
    key = client.post("/api/keys", headers=ADMIN, json={"name": "t"}).json()["key"]
    response = client.post(
        "/v1/chat/completions", headers={"Authorization": f"Bearer {key}"}, json=CHAT
    )
    assert response.status_code == 200

    text = scrape(client).text
    assert 'gateway_requests_total{status="200"}' in text
    assert 'gateway_tokens_total{kind="prompt"}' in text
    assert "gateway_workers_connected 0.0" in text

    with client.websocket_connect("/workers/connect", headers=WORKER_AUTH) as ws:
        ws.send_json(
            {
                "type": "hello",
                "worker_name": "w1",
                "models": ["m"],
                "max_concurrency": 2,
                "agent_version": "test",
            }
        )
        ws.receive_json()
        text = scrape(client).text
        assert "gateway_workers_connected 1.0" in text
        assert 'gateway_worker_max_concurrency{worker="w1"' in text
