import pytest

from app.workers import Worker, WorkerRegistry


def test_round_robin_cycles_across_two_workers():
    registry = WorkerRegistry(strategy="round_robin")
    first = Worker("w1", ["m"], 4, None)
    second = Worker("w2", ["m"], 4, None)
    first.connected_at = 100.0
    second.connected_at = 200.0
    registry.add(first)
    registry.add(second)

    picks = [registry.pick("m") for _ in range(4)]
    assert picks == [first, second, first, second]


def test_random_returns_only_eligible_workers():
    registry = WorkerRegistry(strategy="random")
    eligible = Worker("eligible", ["m"], 2, None)
    full = Worker("full", ["m"], 1, None)
    full.inflight = {"x": None}
    other = Worker("other", ["other"], 2, None)
    registry.add(eligible)
    registry.add(full)
    registry.add(other)

    for _ in range(10):
        assert registry.pick("m") is eligible


def test_least_loaded_is_unchanged():
    registry = WorkerRegistry(strategy="least_loaded")
    small = Worker("small", ["m"], 4, None)
    large = Worker("large", ["m"], 8, None)
    small.inflight = {"a": None, "b": None}
    large.inflight = {"c": None, "d": None, "e": None}
    registry.add(small)
    registry.add(large)

    assert registry.pick("m") is large


def test_invalid_strategy_raises_value_error():
    with pytest.raises(ValueError):
        WorkerRegistry(strategy="invalid")
