# ADR-003: PostgreSQL and Alembic for control-plane persistence

## Status
Accepted

## Context
The control plane needs durable storage for API keys and token usage across container restarts and cloud deployments, while still supporting zero-setup local unit tests.

## Decision
Use `DATABASE_URL` with SQLite as the local/test fallback (`sqlite:///gateway.db` or `tmp_path/test.db` in pytest) and PostgreSQL (`psycopg`) in cloud/container deployments, with schema changes managed by Alembic (`control-plane/migrations/`).

## Consequences
- `pytest` runs fast in isolation using temporary SQLite files with no external database dependency.
- Production deployments (e.g., Neon PostgreSQL) use `alembic upgrade head` via the Helm pre-install/pre-upgrade hook or manually before deploying to Render.
- `db.py` handles dialect differences between `sqlite` and `postgresql` connections.
