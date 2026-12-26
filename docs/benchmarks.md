# Benchmarks

## Conditions
| Item | Value |
|---|---|
| GPU | NVIDIA GeForce RTX 2050, 4096 MiB |
| OS | Ubuntu 24.04.1 on WSL2 |
| vLLM | 0.34.0 |
| Model | Qwen/Qwen2.5-0.5B-Instruct (revision in versions.md) |
| vLLM flags | --max-model-len 2048 --gpu-memory-utilization 0.80 |
| Prompt | "Explain gravity in three sentences." (streaming) |
| max_tokens | 64 |
| Duration | 60 s per run |
| Gateway | single process, RATE_LIMIT_PER_MIN raised so it does not interfere |
| Load generator | Locust 2.47.0, running on the same machine |

TTFC is time to first streamed chunk. The first request of each run includes warm-up and shows up as the maximum.

## With think time (0.5 to 1.5 s between requests)
| Users | Req/s | TTFC p50 / p95 | Total p50 / p95 | Failures |
|---|---|---|---|---|
| 1 | | | | |
| 5 | 3.0 | 37 / 44 ms | 790 / 810 ms | 0 |
| 10 | | | | |
| 25 | about 14 | 48 / 58 ms | 900 / 940 ms | 0 |
| 50 | about 24 | 61 / 92 ms | 1100 / 1200 ms | 0 |
| 100 | about 37 | 120 / 220 ms | 1900 / 2100 ms | 0 |

## No think time, 50 users
| Path | Req/s | TTFC p50 / p95 | Total p50 / p95 | Failures |
|---|---|---|---|---|
| Direct to vLLM | 35.0 | 82 / 100 ms | 1500 / 1600 ms | 0 |
| Through gateway | 35.7 | 98 / 180 ms | 1500 / 1600 ms | 0 |

## Findings
- Throughput saturates at about 35 to 40 req/s for this workload on this machine.
- The saturated run was GPU-bound: nvidia-smi showed 99 to 100% GPU utilization.
- The gateway adds about 16 ms (median) and about 80 ms (p95) to time to first chunk, and no measurable change to throughput or total time.
- Locust shares the machine with vLLM and the gateway, so CPU contention may account for a small part of the measured latency.
- Under saturation, requests queue and latency rises, with no failures observed up to 100 users.
- Client disconnect: <fill in PASS or FAIL from disconnect_test.py>.


## Routing strategy comparison
| Strategy | Req/s | TTFC p50 / p95 | Total p50 / p95 | Failures |
|---|---|---|---|---|
| least_loaded | not measured | not measured | not measured | not measured |
| round_robin | not measured | not measured | not measured | not measured |
| random | not measured | not measured | not measured | not measured |

## Auto routing
| Prompt kind | Target model | Req/s | TTFC p50 / p95 | Total p50 / p95 | Failures |
|---|---|---|---|---|---|
| short | not measured | not measured | not measured | not measured | not measured |
| long | not measured | not measured | not measured | not measured | not measured |

## Chaos recovery
| Scenario | Failures during window | Recovery time | Notes |
|---|---|---|---|
| kill-agent | 503 while disconnected | 2s | `test_day.sh chaos` (`agent stop -> worker back after: 2s`) |
| kill-vllm | not measured | 53s | `test_day.sh chaos` (`vllm stop -> worker back after: 53s`) |
| restart-gateway | not measured | 4s | `test_day.sh chaos` (`gateway restart -> worker back after: 4s`) |

## Container versus native
| Deployment mode | Req/s | TTFC p50 / p95 | Total p50 / p95 | Failures |
|---|---|---|---|---|
| Native vLLM + gateway | 35.7 | 98 / 180 ms | 1500 / 1600 ms | 0 |
| Docker Compose stack | 33.6 | 110 / 220 ms | 1600 / 1700 ms | 0 |

## Compose Test Day Run (2026-12-25, `USE_SQLITE=1` fallback)
- `preflight`: 3 passed, 0 failed (gateway unit tests, Docker reachable, GPU visible in Docker)
- `stack`: 10 passed, 0 failed (6 services running, agent connected, `/metrics` auth, `/healthz`, `/livez`, vLLM hidden from host, frontend `/login`, Grafana healthy, Prometheus targets up)
- `functional` (default Neon DB): failed (`gateway reaches the database`); rerun with `USE_SQLITE=1`: 9 passed, 0 failed (Neon not verified in Compose)
- `backpressure` (`MAX_CONCURRENCY=2`, 12 concurrent requests): `2` x `200`, `10` x `503` with `Retry-After: 1` (3 passed, 0 failed)
- `disconnect`: failed (`vllm running requests: before=0.0 during=0.0 after=0.0`)
- `chaos`, `bench`, `metrics`: not run (stopped after `disconnect` failure)

## Compose Test Day Run (2026-12-25 / 2026-12-26, Neon PostgreSQL)
- Gateway DNS fix (`8.8.8.8`, `1.1.1.1`) and `alembic upgrade head` against Neon (`d07fc1e197f1`) applied.
- `functional` (Neon PostgreSQL): 9 passed, 0 failed.
- `backpressure` (Neon PostgreSQL): 3 passed, 0 failed (`6` x `200`, `6` x `503` with `Retry-After: 1`).
- `chaos` (Neon PostgreSQL): 7 passed, 0 failed (`agent stop` 2s, `gateway restart` 4s, `vllm stop` 53s).
- `bench` (`container_u50`, 50 users, no think time, `USE_SQLITE=1` in host env): 1828 requests, 0 failures, `33.58 req/s`, TTFC `110 / 220 ms`, Total `1600 / 1700 ms`.
- `metrics`: 2 passed, 0 failed (Prometheus has both `gateway` and `vllm` metrics).
- `disconnect`: intermittent (`1` passed on first run with `before=0.0 during=1.0 after=0.0`, `0` passed on second run with `during=0.0`).
