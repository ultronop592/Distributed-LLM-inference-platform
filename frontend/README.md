# CloudScale AI Frontend

Next.js 16 App Router dashboard and public overview for CloudScale AI.

## Routes

- `/` — Public overview, interactive 2D workflow diagram, live inference trace simulator, deployment topologies, and API surface.
- `/architecture` — 3D isometric cluster & routing engine visuals plus 6-stage request lifecycle.
- `/login` — Rate-limited authentication (`POST /api/register`, `POST /api/login`) supporting user accounts (email + password with scrypt hashing) and operator access (`DASHBOARD_PASSWORD`), issuing an HS256 JWT HTTP-only session cookie.
- `/dashboard` — Authenticated operations console displaying connected GPU workers, KV-cache usage, token metrics, and API key management (`POST` / `DELETE /api/keys`).
- `/playground` — Interactive SSE chat completions tester (`POST /api/chat`, `GET /api/models`) using the signed-in user's auto-provisioned backend key (with optional custom key override), live model sync, stream abort, and TTFC/token readout.
- `/telemetry` — Live `/livez`, `/healthz`, and Prometheus `/metrics` scrape table.

## Theme

Supports both Light mode (`#fafafa` / `#ffffff`) and Charcoal Black Dark mode (`#111113` / `#18181b`) via `ThemeToggle` (`localStorage` key `cs_theme`).

## Development

```bash
cp .env.example .env.local
npm install
npm run dev
```

Verify lint and production build:

```bash
npm run lint
npm run build
```
