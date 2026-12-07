# ADR-005: Gateway probes use /livez, and /healthz is an end-to-end check

## Status
Accepted

## Context
The gateway reports two things. `/livez` says the process is running. `/healthz` says an inference worker is connected and can serve requests. GPU workers connect to the gateway through its Kubernetes Service, which only routes to pods that are ready.

## Decision
Liveness and readiness probes for the gateway use `/livez`. `/healthz` is used by `helm test` and by monitoring.

## Consequences
- If readiness used `/healthz`, the gateway would never become ready without a worker, and workers could never connect to it, a deadlock.
- When no worker is connected, the gateway stays reachable and answers inference requests with a clear 503, and the dashboard stays usable.
- vLLM gets its own readiness probe on its `/health`, with a long startup probe for model download and load.
