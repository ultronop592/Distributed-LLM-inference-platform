# Deploying the Gateway on Render

**Status:** Written, not validated. None of these deployment steps have been executed against Render.

## Steps

1. Run database migrations locally against your Neon `DATABASE_URL` before the first deploy:
   ```bash
   cd control-plane
   DATABASE_URL="REPLACE_ME" .venv/bin/alembic upgrade head
   ```
2. In the Render Dashboard, create a new **Blueprint** from this repository (`render.yaml` defines the `cloudscale-gateway` web service on the `free` plan).
3. Fill in the secret environment variables (`sync: false`) in the Render Dashboard:
   - `ADMIN_TOKEN`
   - `WORKER_TOKEN`
   - `METRICS_TOKEN`
   - `DATABASE_URL`
4. Trigger the deploy and wait for `/livez` health checks to pass.
5. Point GPU worker agents at the Render service URL:
   ```bash
   GATEWAY_URL="wss://SERVICE-HOST/workers/connect" WORKER_TOKEN="REPLACE_ME" python worker-agent/agent.py
   ```

## Free-Tier Behavior

Per Render's documentation, free web services spin down after **15 minutes** of inactivity (no inbound HTTP requests or active WebSocket messages) and take roughly **1 minute** to spin back up on the next request. When the gateway spins down, the WebSocket connection drops and the worker agent's exponential-backoff reconnect loop automatically reconnects once the gateway wakes.
