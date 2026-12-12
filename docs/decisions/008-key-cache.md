# ADR-008: In-memory TTL cache for API key lookups

## Status
Accepted

## Context
Every `/v1/chat/completions` and `/v1/models` request validates a bearer API key against the database. Under high concurrency against an external PostgreSQL database (such as Neon), a database round-trip per request adds latency and connection pressure.

## Decision
Add a thread-safe, bounded (1024 entries) in-memory TTL cache (`control-plane/app/keycache.py`) keyed by SHA-256 `key_hash` with configurable `KEY_CACHE_TTL` (default `30` seconds, `0` disables). Cache only active key rows, and clear the cache on `DELETE /api/keys/{key_id}`.

## Consequences
- Repeated requests with the same API key avoid database queries within the TTL window.
- Revocations take effect immediately on the single gateway replica.
- In a multi-replica deployment, other replicas could continue accepting a revoked key until `KEY_CACHE_TTL` expires.
