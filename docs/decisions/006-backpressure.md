# ADR-006: Bounded wait queue, then 503 with Retry-After

## Status
Accepted

## Context
Each worker advertises a concurrency limit. When every worker serving a model is at its limit, new requests cannot start immediately.

## Decision
Requests wait up to QUEUE_TIMEOUT seconds (default 2) in a bounded waiting room (MAX_QUEUE, default 32), polling for a free slot. If the room is full or the wait expires, the gateway answers 503 with Retry-After. A model that has workers is never sent to the direct fallback URL.

## Consequences
- 429 stays reserved for per-key rate limits, 503 means the platform is busy.
- Polling is simple but not strictly first-in-first-out.
- The picker ranks workers by in-flight requests divided by their limit, with KV cache usage as a tie-break. The gateway's in-flight count is used because it is immediate, while heartbeat values can be up to five seconds old.
