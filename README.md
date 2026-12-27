# CloudScale AI

## The Problem

Running an open-weight language model on a local or private GPU is straightforward, but operating it as a reliable multi-tenant service is difficult. Raw inference engines lack user authentication, API key management, per-tenant rate limiting, token accounting, and overload protection against sudden traffic bursts. In addition, private workstations and cloud GPU nodes often sit behind NAT or strict firewalls where exposing inbound ports to the internet is unsafe or blocked.

## Our Solution

CloudScale AI separates the lightweight control plane from heavy GPU compute so you can serve open-weight models safely across hybrid infrastructure. A cloud-ready FastAPI gateway handles JWT-authenticated user access, SHA-256 API keys, rate limiting, bounded queuing, and SSE token streaming, while outbound WebSocket worker agents connect your private or cloud GPUs without opening a single inbound firewall port. Users can register, sign in, and test live streaming models directly in the web playground without manually managing keys, while operators monitor worker capacity, KV-cache utilization, and Prometheus telemetry in real time.

---

## Core Capabilities

- **Multi-Tenant Authentication & JWT Sessions**: Users can create an account or sign in with email and password (`scrypt` hashing + `HS256` JWT session cookies). Each account automatically receives a backend API key for seamless Playground access, while operators can sign in with administrator credentials.
- **OpenAI-Compatible Streaming Gateway**: Supports standard chat completions with real-time Server-Sent Events (SSE) streaming, client disconnect cancellation propagation, and model discovery.
- **Outbound Reverse-Connect GPU Workers**: GPU worker agents initiate outbound WebSocket connections to the control plane, keeping GPU hosts isolated from inbound network traffic.
- **Load-Aware Routing & Auto Model Selection**: Dispatches requests using `least_loaded`, `round_robin`, or `random` worker selection, and optionally routes short vs. long prompts between compact and larger models.
- **Bounded Queue Backpressure**: Protects GPU memory during traffic spikes by queuing excess requests briefly in a bounded waiting room before shedding load cleanly with HTTP 503 and retry guidance.
- **Interactive Operations Console & Telemetry**: Full-width Next.js interface with Light and Charcoal Dark themes, 2D performance graphs, worker capacity gauges, per-key token usage tracking, and Prometheus/Grafana integration.

---

## System Overview

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend Console | Next.js 16, TypeScript, Tailwind CSS | Public overview, 2D workflow and scaling graphs, JWT login/registration, Playground, Operations Console, Telemetry |
| Control-Plane Gateway | Python 3.12, FastAPI, SQLAlchemy, Alembic | API key authentication with in-memory TTL cache, rate limiting, routing, bounded queuing, SSE streaming, Prometheus metrics |
| Compute Worker Agent | Python 3.12, WebSockets, HTTPX | Outbound tunnel registration, 5-second GPU heartbeats, request multiplexing, upstream cancellation on client disconnect |
| Inference Engine | vLLM (OpenAI-compatible server) | Real GPU token generation with continuous batching and KV-cache metrics |
| Persistence | PostgreSQL (Neon) / SQLite | API key metadata, revocation state, and per-key prompt/completion token accounting |
| Observability & Testing | Prometheus, Grafana, Locust | Live latency/throughput dashboards, load-test matrices, and chaos recovery verification |

---

## Supported Environments & Deployment

CloudScale AI is designed to run across three primary topologies:

1. **Single-Node GPU Workstation**: Runs the inference engine, worker agent, gateway, web console, Prometheus, and Grafana together on a Linux or Windows WSL2 GPU machine (validated on an NVIDIA RTX 2050 with 4 GB VRAM).
2. **Kubernetes Cluster**: Deploys stateless gateway and frontend pods alongside GPU-scheduled inference pods using Helm charts, split liveness/readiness probes, and persistent model caches.
3. **Hybrid Cloud + Edge GPU**: Hosts the stateless control-plane gateway in the cloud (for example on Render) while connecting private workstation or cloud GPU workers over outbound WebSocket tunnels.

---

## Security & Privacy Practices

- API keys are stored only as SHA-256 hashes in the database and cached in memory with a configurable TTL that clears immediately upon revocation.
- User passwords are hashed with `scrypt` and per-user random salts; session cookies are `HttpOnly`, `SameSite=Lax`, and signed with `HS256` JWTs.
- All environment secrets, database credentials, and local user stores are excluded from version control.

---

## Documentation Index

All setup instructions, CLI commands, architecture diagrams, and benchmark procedures are maintained in the `docs/` directory:

- **Complete Technical Reference & Commands**: [`docs/documentation.md`](docs/documentation.md)
- **Architecture Notes**: [`docs/architecture.md`](docs/architecture.md)
- **Frontend Guide**: [`docs/frontend-guide.md`](docs/frontend-guide.md)
- **Benchmarks & Load Results**: [`docs/benchmarks.md`](docs/benchmarks.md)
- **Chaos Testing Procedure**: [`docs/chaos.md`](docs/chaos.md)
- **Security Design**: [`docs/security.md`](docs/security.md)
- **Pinned Software Versions**: [`docs/versions.md`](docs/versions.md)
- **Architecture Decision Records**: [`docs/decisions/`](docs/decisions/)
