# CloudScale AI Frontend Architecture & Step-by-Step Procedure

## 1. Design System & Theme Architecture

- **Light Mode:** `#fafafa` canvas, `#ffffff` surfaces, `1px` `zinc-200` hairline borders, `#09090b` ink-black accents.
- **Charcoal Black Dark Mode:** `#111113` canvas, `#18181b` surfaces, `#27272a` hairline borders, `#fafafa` high-contrast text.
- **Theme Switching:** Configured via `@custom-variant dark (&:where(.dark, .dark *));` in `frontend/app/globals.css`, an inline pre-paint script in `frontend/app/layout.tsx` (`localStorage` key `cs_theme`), and `frontend/components/theme-toggle.tsx` (`useSyncExternalStore`).

## 2. Pages & Backend Integration

| Route | Auth | Backend Endpoints Used | Purpose |
|---|---|---|---|
| `/` | Public | — | Project overview, live SSE inference trace simulator, interactive 2D character workflow, 3D isometric topology, deployment modes, API surface |
| `/architecture` | Public | — | 3D isometric cluster & routing engine diagrams + 6-stage request lifecycle trace |
| `/login` | Public | `POST /api/login` | Rate-limited admin sign-in (5 attempts / 5 min) issuing HMAC-SHA256 `cs_session` cookie |
| `/dashboard` | Protected | `/api/workers`, `/api/keys`, `/api/usage`, `/healthz` | Operations Console with KPI cards, GPU worker KV-cache table, API key create/copy/revoke, cURL helper |
| `/playground` | Protected | `POST /api/chat` -> `POST /v1/chat/completions` | Live browser SSE streaming playground with TTFC, total time, and token counters |
| `/telemetry` | Protected | `/livez`, `/healthz`, `/api/workers`, `/api/usage`, `/metrics` | Gateway probes and Prometheus metric table |

## 3. Server-Side API Routes

- `POST /api/login` (`frontend/app/api/login/route.ts`): Validates `DASHBOARD_PASSWORD` with `login-limiter.ts` protection and sets `cs_session`.
- `POST /api/logout` (`frontend/app/api/logout/route.ts`): Clears `cs_session`.
- `POST / DELETE /api/keys` (`frontend/app/api/keys/route.ts`): Proxies key creation and revocation to the FastAPI gateway using server-only `ADMIN_TOKEN`.
- `POST /api/chat` (`frontend/app/api/chat/route.ts`): Proxies streaming SSE chat completions to `/v1/chat/completions` using the user-supplied `csk_...` API key.

## 4. 2D & 3D Technical Visuals

- `frontend/public/images/isometric-cluster.svg`: 3D isometric cloud gateway + GPU worker stack with 2D operator characters.
- `frontend/public/images/routing-engine.svg`: Auth, KeyCache, RateLimiter, AutoRouter, and `least_loaded` / `round_robin` / `random` pipeline.
- `frontend/public/images/hybrid-topology.svg`: Control plane vs. data plane NAT traversal diagram.
- `frontend/public/images/gpu-hardware.svg`: RTX 2050 4 GB hardware and Locust benchmark summary visual.

## 5. Step-by-Step Local Verification Procedure

1. Configure `frontend/.env.local` from `frontend/.env.example` (`GATEWAY_URL`, `ADMIN_TOKEN`, `DASHBOARD_PASSWORD`, `SESSION_SECRET`, and optionally `METRICS_TOKEN`).
2. Start the FastAPI gateway in `control-plane/`:
   ```bash
   cd control-plane
   ADMIN_TOKEN="dev-admin" WORKER_TOKEN="dev-worker" METRICS_TOKEN="dev-metrics" .venv/bin/uvicorn app.main:app --port 8080
   ```
3. Verify frontend lint and production build:
   ```bash
   cd frontend
   npm run lint
   npm run build
   ```
4. Start the frontend server (`npm run dev -- -p 3000`) and verify:
   - `/` loads with Light/Dark toggle and interactive workflow tabs.
   - `/architecture` renders the 3D isometric and routing diagrams.
   - `/login` authenticates and redirects to `/dashboard`.
   - `/dashboard` creates, copies, and revokes API keys.
   - `/playground` streams tokens via `/api/chat` and displays TTFC.
   - `/telemetry` displays `/livez`, `/healthz`, and `/metrics` samples.
