import os
import threading
import time

MAX_ENTRIES = 1024
now = time.monotonic

_lock = threading.Lock()
_store = {}


def _ttl() -> float:
    return float(os.getenv("KEY_CACHE_TTL", "30"))


def get(key_hash: str):
    if _ttl() <= 0:
        return None
    with _lock:
        entry = _store.get(key_hash)
        if entry is None:
            return None
        expires_at, row = entry
        if now() >= expires_at:
            _store.pop(key_hash, None)
            return None
        return row


def put(key_hash: str, row) -> None:
    ttl = _ttl()
    if ttl <= 0 or row is None:
        return
    with _lock:
        current = now()
        _store.pop(key_hash, None)
        if len(_store) >= MAX_ENTRIES:
            expired = [k for k, (exp, _) in _store.items() if current >= exp]
            for k in expired:
                _store.pop(k, None)
            while len(_store) >= MAX_ENTRIES:
                _store.pop(next(iter(_store)))
        _store[key_hash] = (current + ttl, row)


def clear() -> None:
    with _lock:
        _store.clear()
