# ADR-004: Dashboard authentication via signed HTTP-only cookie

## Status
Accepted

## Context
The Next.js dashboard calls administrative endpoints (`/api/keys`, `/api/workers`, `/api/usage`) that require `ADMIN_TOKEN`. Exposing `ADMIN_TOKEN` to browser JavaScript would leak administrative control over the gateway.

## Decision
Keep `ADMIN_TOKEN` strictly server-side in Next.js Route Handlers and Server Components. Authenticate dashboard users against `DASHBOARD_PASSWORD` on `POST /api/login` (protected by an in-memory per-IP rate limiter) and issue an HMAC-SHA256 signed `httpOnly`, `sameSite: "strict"` session cookie (`cs_session`) signed with `SESSION_SECRET`.

## Consequences
- Browser clients never see `ADMIN_TOKEN`.
- Session state is stateless and verified on the server without a separate session database.
- Because the login limiter is in-memory, rate-limit counters reset on container restart and are per-instance.
