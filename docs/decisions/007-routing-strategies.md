# ADR-007: Pluggable worker routing strategies and auto model routing

## Status
Accepted

## Context
Benchmarking and multi-model deployments require comparing different worker selection policies and routing prompts of different sizes to appropriately sized models.

## Decision
Support `ROUTING_STRATEGY` (`least_loaded`, `round_robin`, `random`) in `WorkerRegistry` and prompt-length-based `model: "auto"` resolution in `main.py` using `AUTO_SMALL_MODEL`, `AUTO_LARGE_MODEL`, and `AUTO_THRESHOLD_CHARS`.

## Consequences
- `least_loaded` remains the default, ranking eligible workers by `(inflight / max_concurrency, kv_cache_usage, connected_at)`.
- `round_robin` and `random` allow controlled A/B latency and load-distribution benchmarks.
- `model: "auto"` is transparent to OpenAI-compatible clients and exposed on `GET /v1/models` when configured.
