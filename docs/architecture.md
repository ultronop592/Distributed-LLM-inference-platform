# CloudScale AI Architecture

## Components

- **Control Plane and Gateway (`control-plane/app/`)**: FastAPI application serving OpenAI-compatible inference (`/v1/chat/completions`, `/v1/models`), administrative endpoints (`/api/keys`, `/api/usage`, `/api/workers`), health probes (`/livez`, `/healthz`), Prometheus metrics (`/metrics`), and the worker WebSocket endpoint (`/workers/connect`).
- **Database (`control-plane/app/db.py`, `control-plane/migrations/`)**: SQLite (local default) or PostgreSQL (Neon) managed via Alembic migrations. Stores only API key metadata (id, name, SHA-256 `key_hash`, prefix, timestamps) and aggregated usage counters (`requests`, `prompt_tokens`, `completion_tokens`). Prompts and completions are never stored or logged.
- **Worker Agent (`worker-agent/agent.py`)**: Outbound WebSocket client running alongside vLLM on the GPU host. Scrapes vLLM `/metrics`, sends periodic heartbeats (`running`, `waiting`, `kv_cache_usage`), and multiplexes streamed inference responses back to the gateway.
- **Dashboard (`frontend/`)**: Next.js App Router application. Server-side API routes authenticate admin sessions via HMAC-SHA256 cookies and proxy management requests to the gateway using `ADMIN_TOKEN`.
- **Observability (`observability/`)**: Prometheus scraping `/metrics` on the gateway (Bearer token protected) and vLLM, plus provisioned Grafana dashboards.

## Request Flow

1. Client sends `POST /v1/chat/completions` with an `Authorization: Bearer <API_KEY>` header.
2. `require_api_key` hashes the token with SHA-256, checks `keycache` (`KEY_CACHE_TTL`), and queries `db.get_active_by_hash` on a cache miss.
3. `SlidingWindowLimiter` enforces per-key `RATE_LIMIT_PER_MIN`.
4. `read_body` enforces `MAX_BODY_BYTES` and JSON object structure.
5. `resolve_auto_model` rewrites `model: "auto"` to `AUTO_SMALL_MODEL` or `AUTO_LARGE_MODEL` based on `AUTO_THRESHOLD_CHARS`.
6. `acquire_worker` selects an eligible worker using `ROUTING_STRATEGY` (`least_loaded`, `round_robin`, or `random`) or waits up to `QUEUE_TIMEOUT` seconds in a bounded queue (`MAX_QUEUE`).
7. The gateway dispatches the request over the selected worker's outbound WebSocket ([ADR-002](decisions/002-worker-protocol.md)) and streams SSE chunks back through `metered`, recording token usage and Prometheus histograms.

## Deployment Modes

- **Local Compose (`infrastructure/docker/compose.yaml`)**: Runs `vllm`, `gateway`, `agent`, `frontend`, `prometheus`, and `grafana` on a single host.
- **Kubernetes / k3s with Helm (`infrastructure/helm/cloudscale/`)**: Deploys `gateway`, `agent`, `frontend`, `vllm` (with GPU `RuntimeClass` and model cache PVC), an Alembic pre-install/pre-upgrade Job, and a `helm test` pod targeting `/healthz`.
- **Hybrid Cloud (Render Gateway + AWS GPU Worker)**: `render.yaml` deploys `cloudscale-gateway` on Render (`free` plan); `infrastructure/docker/compose.worker.yaml` runs `vllm-small`/`vllm-large` and `agent-small`/`agent-large` on an AWS GPU node connecting outbound to `wss://<gateway>/workers/connect`.

## Failure Behavior

| Status | Error Type | Trigger in Code |
|---|---|---|
| `400` | `invalid_request` | Invalid JSON, non-object JSON body, or `model="auto"` when unconfigured |
| `401` | `authentication_error` | Missing/invalid/revoked API key, invalid `ADMIN_TOKEN`, or invalid `METRICS_TOKEN` |
| `404` | `not_found` | `DELETE /api/keys/{key_id}` for missing or already-revoked key |
| `413` | `request_too_large` | Body exceeds `MAX_BODY_BYTES` |
| `429` | `rate_limit_error` | Per-key rate limit exceeded (returns `Retry-After`) |
| `502` | `bad_gateway` | Worker failed, disconnected in-flight, or returned invalid JSON |
| `503` | `service_unavailable` / `overloaded_error` | No worker online (`DIRECT_FALLBACK=false`), unconfigured admin/metrics token, or queue full/timed out (`Retry-After: 1`) |
| `504` | `gateway_timeout` | `WORKER_START_TIMEOUT`, `WORKER_CHUNK_TIMEOUT`, or upstream HTTP read/write/pool timeout |

For measured performance numbers, see [`docs/benchmarks.md`](benchmarks.md).
