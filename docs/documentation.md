# CloudScale AI — Complete Technical Documentation

This document provides the end-to-end technical reference for CloudScale AI, covering the problem statement, system architecture, workflow diagrams, frontend application, backend control plane, worker agent, observability stack, deployment environments, and operational commands.

---

## 1. Problem Statement & Solution

### The Problem
Running an open-weight large language model with an inference engine such as vLLM on a single GPU is straightforward, but operating it as a multi-tenant service is difficult:
- Raw inference servers do not provide user authentication, API key lifecycle management, per-tenant rate limiting, or token usage metering.
- Sudden request bursts can exhaust GPU KV-cache memory and degrade or crash active inference sessions.
- Local workstations and private GPU servers typically sit behind NAT or corporate firewalls where opening inbound ports to the public internet is undesirable or impossible.

### Our Solution
CloudScale AI separates the lightweight **control plane** (authentication, rate limiting, routing, queuing, and usage metering) from the GPU **compute plane**. A FastAPI gateway runs in the cloud or locally, while outbound WebSocket worker agents dial out from GPU nodes behind any firewall. Clients interact through an OpenAI-compatible SSE API or a Next.js web console with HS256 JWT authentication and automatic API key provisioning.

---

## 2. System Architecture & Workflow Graphs

### 2.1 High-Level Hybrid-Cloud Topology

```mermaid
flowchart LR
    User["User Browser / API Client"] -->|HTTPS / SSE| Frontend["Next.js 16 Frontend (:3000)"]
    User -->|Bearer csk_... / SSE| Gateway["FastAPI Control-Plane Gateway (:8080)"]
    Frontend -->|ADMIN_TOKEN / Bearer| Gateway
    Gateway -->|SQLAlchemy + Alembic| DB[("PostgreSQL (Neon) or SQLite")]
    Gateway -->|Scrape /metrics| Prom["Prometheus (:9090)"]
    Prom --> Graf["Grafana (:3001)"]

    subgraph GPUHost["Private / Cloud GPU Host (Zero Inbound Ports)"]
        Agent["Worker Agent (agent.py)"] -->|Outbound WebSocket /workers/connect| Gateway
        Agent -->|HTTP /v1/chat/completions| VLLM["vLLM Engine (:8000)"]
        VLLM -->|/metrics| Prom
    end
```

### 2.2 Request, Auto-Routing, and Streaming Sequence

```mermaid
sequenceDiagram
    participant C as Client / Playground
    participant G as FastAPI Gateway
    participant K as KeyCache + DB
    participant Q as WorkerRegistry / Queue
    participant A as Worker Agent (WS)
    participant V as vLLM Engine

    C->>G: POST /v1/chat/completions (Bearer key)
    G->>K: Check SHA-256 hash in KeyCache (30s TTL)
    K-->>G: Active key metadata
    G->>G: SlidingWindowLimiter (429 if exceeded)
    G->>G: Auto-route model if model="auto"
    G->>Q: Pick worker (least_loaded / round_robin / random)
    alt All workers at max_concurrency
        Q->>Q: Wait up to QUEUE_TIMEOUT in MAX_QUEUE
        Note over G,C: Return 503 + Retry-After: 1 if full/expired
    end
    G->>A: WS frame {"type":"request", ...}
    A->>V: HTTP POST /v1/chat/completions (stream=true)
    loop Token Generation
        V-->>A: SSE chunk
        A-->>G: WS frame {"type":"response_chunk"}
        G-->>C: SSE delta chunk (records TTFC)
    end
    V-->>A: [DONE] + usage
    A-->>G: WS frame {"type":"response_end", tokens}
    G->>K: Persist prompt + completion token usage
```

### 2.3 Client Disconnect & GPU Cancellation Flow

```mermaid
flowchart TD
    ClientDisconnect["Client closes SSE stream early"] --> GatewayDetect["Gateway detects stream exit before response_end"]
    GatewayDetect --> SendCancel["Gateway sends WS cancel frame to Worker Agent"]
    SendCancel --> CloseUpstream["Agent cancels in-flight HTTP request to vLLM"]
    CloseUpstream --> FreeSlot["vLLM aborts decoding and frees KV-cache slot"]
```

---

## 3. Frontend Architecture (`frontend/`)

Built with Next.js 16 App Router, React 19, TypeScript, and Tailwind CSS v4 (`@tailwindcss/turbopack`).

### 3.1 Theme & UI Design
- **Light-First & Charcoal Dark Mode**: Default light palette (`#fafafa` canvas, `#ffffff` cards, `1px` `zinc-200` hairlines, `#09090b` ink black) paired with a Charcoal Black dark mode (`#111113` canvas, `#18181b` cards).
- **Global Theme Switcher**: `components/theme-toggle.tsx` uses `useSyncExternalStore` to synchronize the `.dark` class on `<html>` and persist preference in `localStorage` (`cs_theme`) across all pages.

### 3.2 JWT Authentication & User Key Provisioning
- **HS256 JWT Utility (`lib/jwt.ts`)**: Signs and verifies standard `header.payload.signature` tokens using `node:crypto` (`createHmac("sha256", ...)` and `timingSafeEqual`).
- **Server-Side User Store (`lib/users.ts`)**: Stores registered users in `frontend/.data/users.json` (git-ignored) with `scrypt` password hashes and 16-byte per-user random salts. Upon registration or first sign-in, the Next.js server automatically provisions a backend `csk_...` API key via `POST /api/keys` on the FastAPI gateway.
- **Session Cookies (`lib/session.ts`)**: Issues an `httpOnly`, `sameSite: "lax"` cookie (`cs_session`, 8-hour TTL) containing `{ sub, email, name, role, keyId, iat, exp }`. Supports both standard user accounts and operator sign-in via `DASHBOARD_PASSWORD`.
- **Rate Limiter (`lib/login-limiter.ts`)**: Per-IP and per-account sliding-window limiter (25 attempts per 5-minute window) protecting `/api/login` and `/api/register`.

### 3.3 Pages & API Routes
- **Public Pages** (no CLI commands or secrets exposed):
  - `/` (`app/page.tsx`): Platform overview, live SSE stream simulator (`components/live-stream-preview.tsx`), interactive 2D workflow diagram (`components/workflow-diagram.tsx`), interactive 2D SVG performance charts (`components/performance-charts.tsx`), and engineering rationale.
  - `/architecture` (`app/architecture/page.tsx`): Hybrid-cloud topology visuals and 6-stage request lifecycle.
  - `/login` (`app/login/page.tsx`): Tabbed Sign In, Create Account, and Operator Admin authentication.
- **Authenticated Pages** (protected by `getSession()`):
  - `/dashboard` (`app/dashboard/page.tsx`): Live worker inventory, KV-cache utilization, token accounting, API key creation/revocation (`components/key-manager.tsx`), and auto-refresh controls.
  - `/playground` (`app/playground/page.tsx`): Interactive SSE streaming client (`components/playground-client.tsx`) bound automatically to the signed-in user's backend API key (with optional custom key override), live model sync, stream abort, and TTFC/total latency readouts.
  - `/telemetry` (`app/telemetry/page.tsx`): Live `/livez`, `/healthz`, worker snapshot, and Prometheus `/metrics` table.
- **Next.js API Routes**:
  - `POST /api/register`, `POST /api/login`, `POST /api/logout`, `GET /api/me`
  - `GET/POST/DELETE /api/keys`
  - `GET /api/models` (proxies gateway `/v1/models`)
  - `POST /api/chat` (proxies SSE stream to gateway `/v1/chat/completions`)

---

## 4. Backend Control Plane (`control-plane/`)

Built with Python 3.12, FastAPI, Uvicorn, SQLAlchemy, Alembic, and `prometheus_client`.

### 4.1 Core Modules
- `app/main.py`: FastAPI entrypoint, request ID middleware, `/livez`, `/healthz`, `/metrics`, `/workers/connect`, `/v1/models`, `/v1/chat/completions`, `/api/keys`, `/api/usage`, and `/api/workers`.
- `app/auth.py` & `app/keycache.py`: SHA-256 bearer token hashing with a thread-safe 1024-entry TTL cache (`KEY_CACHE_TTL`, default `30` seconds; `0` disables). Revoking a key clears the cache immediately.
- `app/ratelimit.py`: Per-key `SlidingWindowLimiter` returning HTTP `429` with `Retry-After` when `RATE_LIMIT_PER_MIN` is exceeded.
- `app/workers.py`: `WorkerRegistry` supporting three routing strategies via `ROUTING_STRATEGY`:
  - `least_loaded` (default): minimizes `(inflight / max_concurrency, kv_cache_usage, connected_at)`.
  - `round_robin`: per-model rotating index across eligible workers.
  - `random`: uniform random choice across eligible workers.
- **Auto Model Routing**: When `model="auto"` and `AUTO_SMALL_MODEL` / `AUTO_LARGE_MODEL` are configured, prompts exceeding `AUTO_THRESHOLD_CHARS` (default `400`) route to the large model; shorter prompts route to the small model.
- **Backpressure & Bounded Queue**: When all eligible workers are at `max_concurrency`, requests wait up to `QUEUE_TIMEOUT` (default `2` seconds) inside a bounded queue (`MAX_QUEUE`, default `32`) before returning HTTP `503` with `Retry-After: 1`.
- `app/metrics.py`: Exports `gateway_requests_total`, `gateway_rejections_total`, `gateway_tokens_total`, `gateway_queue_depth`, `gateway_queue_wait_seconds`, `gateway_time_to_first_chunk_seconds`, `gateway_request_duration_seconds`, `gateway_auto_route_total`, and live worker gauges.
- `app/db.py` & `migrations/`: SQLAlchemy tables `api_keys` and `usage`, supporting PostgreSQL (Neon) via Alembic migrations and SQLite for local/unit-test runs.

---

## 5. Worker Agent & Compute Plane (`worker-agent/`)

- `agent.py` connects outbound to `GATEWAY_URL` (`ws://.../workers/connect`) using `WORKER_TOKEN`.
- Discovers models from `VLLM_URL` (`/v1/models`) and sends a `hello` registration frame with `max_concurrency`.
- Sends `heartbeat` frames every 5 seconds with `running`, `waiting`, and `kv_cache_usage` metrics scraped from vLLM `/metrics`.
- Multiplexes concurrent streaming chat requests and propagates client disconnect cancellations immediately to vLLM.

---

## 6. Supported Systems & Deployment Environments

| Environment | Components Running | Notes |
|---|---|---|
| Local Workstation (Windows WSL2 Ubuntu / Linux + NVIDIA GPU) | vLLM, Gateway, Worker Agent, Frontend, Prometheus, Grafana | Verified on NVIDIA RTX 2050 (4 GB VRAM) using Docker Compose |
| Kubernetes (`k3s` + Helm) | Gateway, Agent, Frontend, optional vLLM pod (`infrastructure/helm/cloudscale/`) | Includes `/livez` and `/healthz` probes and model cache PVC |
| Hybrid Cloud (Render + AWS / Local GPU) | Gateway on Render (`render.yaml`), Worker + vLLM on GPU node (`infrastructure/docker/compose.worker.yaml`) | Zero inbound ports required on the GPU node |

---

## 7. Operational & Development Commands

> Replace placeholder values (`REPLACE_ME`) with your own local environment configuration. Never commit `.env` files or secret tokens.

### 7.1 Backend Control Plane (Development & Tests)

```bash
cd control-plane
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.lock.txt

# Run unit & integration test suite (39 tests)
.venv/bin/python -m pytest -q

# Run in-process gateway latency & throughput benchmark
.venv/bin/python benchmarks/benchmark_gateway.py -n 100

# Start FastAPI gateway locally
uvicorn app.main:app --host 0.0.0.0 --port 8080
```

### 7.2 Frontend Application (Development & Build)

```bash
cd frontend
cp .env.example .env.local
# Edit .env.local to set GATEWAY_URL, ADMIN_TOKEN, DASHBOARD_PASSWORD, SESSION_SECRET

npm install
npm run dev
npm run lint
npm run build
```

### 7.3 Full 6-Service Docker Compose Stack

```bash
cd infrastructure/docker
docker compose build
docker compose up -d
docker compose ps
docker compose logs --tail=50 gateway agent
```

### 7.4 Load Testing & Chaos Tooling

```bash
cd load-testing
source .venv/bin/activate
API_KEY=REPLACE_ME USERS="1 10 25" DURATION=60s bash run_matrix.sh
python3 summarize.py

# Chaos recovery test (from repo root)
bash chaos/chaos_compose.sh restart-gateway
```

### 7.5 Kubernetes (Helm)

```bash
helm upgrade --install cloudscale infrastructure/helm/cloudscale \
  --namespace cloudscale --create-namespace
```

---

## 8. Measured Benchmark Reference

In-process gateway benchmark (`control-plane/benchmarks/benchmark_gateway.py -n 100`, temporary SQLite DB, mock WebSocket worker):

| Endpoint | Requests | Errors | Req/s | p50 (ms) | p95 (ms) | p99 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| `GET /livez` | 100 | 0 | 396.3 | 2.31 | 3.51 | 4.55 |
| `GET /v1/models` (KeyCache) | 100 | 0 | 329.3 | 2.87 | 3.58 | 6.52 |
| `POST /v1/chat/completions` (JSON) | 100 | 0 | 117.0 | 8.17 | 11.47 | 12.65 |
| `POST /v1/chat/completions` (SSE) | 100 | 0 | 156.2 | 5.79 | 9.24 | 14.33 |

For full hardware load-test matrices and chaos procedures, see [benchmarks.md](benchmarks.md), [chaos.md](chaos.md), [versions.md](versions.md), and [security.md](security.md).
