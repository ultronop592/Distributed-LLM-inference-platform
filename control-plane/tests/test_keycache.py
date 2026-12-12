from app import db, keycache

ADMIN = {"Authorization": "Bearer test-admin"}
CHAT = {"model": "m", "messages": [{"role": "user", "content": "hi"}]}


def make_key(client):
    return client.post("/api/keys", headers=ADMIN, json={"name": "t"}).json()["key"]


def auth(key):
    return {"Authorization": f"Bearer {key}"}


def test_second_request_uses_cache(client, monkeypatch):
    key = make_key(client)
    calls = 0
    original = db.get_active_by_hash

    def counted(key_hash):
        nonlocal calls
        calls += 1
        return original(key_hash)

    monkeypatch.setattr(db, "get_active_by_hash", counted)

    assert client.post("/v1/chat/completions", headers=auth(key), json=CHAT).status_code == 200
    assert client.post("/v1/chat/completions", headers=auth(key), json=CHAT).status_code == 200
    assert calls == 1


def test_revoke_clears_cache_immediately(client):
    key = make_key(client)
    assert client.post("/v1/chat/completions", headers=auth(key), json=CHAT).status_code == 200
    assert client.delete("/api/keys/1", headers=ADMIN).status_code == 200
    assert client.post("/v1/chat/completions", headers=auth(key), json=CHAT).status_code == 401


def test_cache_expires_after_ttl(client, monkeypatch):
    clock = {"now": 100.0}
    monkeypatch.setattr(keycache, "now", lambda: clock["now"])
    monkeypatch.setenv("KEY_CACHE_TTL", "10")

    key = make_key(client)
    calls = 0
    original = db.get_active_by_hash

    def counted(key_hash):
        nonlocal calls
        calls += 1
        return original(key_hash)

    monkeypatch.setattr(db, "get_active_by_hash", counted)

    assert client.post("/v1/chat/completions", headers=auth(key), json=CHAT).status_code == 200
    clock["now"] = 105.0
    assert client.post("/v1/chat/completions", headers=auth(key), json=CHAT).status_code == 200
    assert calls == 1

    clock["now"] = 111.0
    assert client.post("/v1/chat/completions", headers=auth(key), json=CHAT).status_code == 200
    assert calls == 2


def test_ttl_zero_disables_cache(client, monkeypatch):
    monkeypatch.setenv("KEY_CACHE_TTL", "0")
    key = make_key(client)
    calls = 0
    original = db.get_active_by_hash

    def counted(key_hash):
        nonlocal calls
        calls += 1
        return original(key_hash)

    monkeypatch.setattr(db, "get_active_by_hash", counted)

    assert client.post("/v1/chat/completions", headers=auth(key), json=CHAT).status_code == 200
    assert client.post("/v1/chat/completions", headers=auth(key), json=CHAT).status_code == 200
    assert calls == 2
