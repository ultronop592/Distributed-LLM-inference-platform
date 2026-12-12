# Security Posture and Known Gaps

## Implemented Controls

- **Hashed API Keys (`control-plane/app/auth.py`)**: Raw keys (`csk_...`) are shown once on creation and stored as SHA-256 digests (`hash_key`).
- **Constant-Time Token Checks (`auth.py`, `main.py`, `frontend/lib/session.ts`)**: `ADMIN_TOKEN`, `WORKER_TOKEN`, `METRICS_TOKEN`, and dashboard session signatures/passwords are compared with `hmac.compare_digest` or `crypto.timingSafeEqual`.
- **No Prompt/Completion Logging**: Neither the gateway nor the worker agent logs request prompts or generated completions.
- **Request Guards**: `MAX_BODY_BYTES` (default 65536), per-key sliding-window rate limiting (`RATE_LIMIT_PER_MIN`), and bounded wait queue (`MAX_QUEUE`, `QUEUE_TIMEOUT`).
- **Dashboard Session & Brute-Force Protection**: Signed `httpOnly`, `sameSite: "strict"` cookies (`SESSION_SECRET`) and an in-memory login rate limiter (`frontend/lib/login-limiter.ts`, 5 failed attempts per 5 minutes -> HTTP 429).
- **Non-Root Containers**: `control-plane/Dockerfile`, `worker-agent/Dockerfile`, and `frontend/Dockerfile` drop privileges to non-root users (`uid 10001` / `node`), and Helm templates enforce `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, and `capabilities.drop: [ALL]`.

## Known Gaps

- **vLLM container runs as root**: Both `compose.yaml` and the Helm `vllm` Deployment run `vllm/vllm-openai` as root.
- **Kubernetes Secrets are not encrypted at rest by default**: `cloudscale-secrets` is base64-encoded in etcd unless k3s `--secrets-encryption` is enabled.
- **No TLS termination in Compose**: `infrastructure/docker/compose.yaml` binds HTTP/WS on `127.0.0.1` without TLS.
- **Single-replica in-memory state**: `SlidingWindowLimiter`, `WorkerRegistry`, `keycache`, and `frontend/lib/login-limiter.ts` live in process memory and assume a single replica.
- **Key cache revocation window across replicas**: While `DELETE /api/keys/{key_id}` calls `keycache.clear()` on the handling instance, a second replica could serve a revoked key until `KEY_CACHE_TTL` expires.
- **Metrics token file permissions on the host**: `infrastructure/docker/secrets/metrics_token` mounted into Prometheus must be restricted (`chmod 600` / appropriate container UID permissions) on the host.
