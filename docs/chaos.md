# Chaos and Recovery Measurement Procedure

## Prerequisites
- Running Compose stack (`infrastructure/docker/compose.yaml`) with gateway, worker agent, vLLM, Prometheus, and Grafana healthy.
- Valid `API_KEY` exported for Locust.

## Procedure
1. Start a sustained Locust load run against the gateway (`load-testing/run_matrix.sh` or `locust -f load-testing/locustfile.py --headless ...`).
2. While requests are in flight, execute one subcommand from `chaos/chaos_compose.sh`:
   - `./chaos/chaos_compose.sh kill-agent`
   - `./chaos/chaos_compose.sh kill-vllm`
   - `./chaos/chaos_compose.sh restart-gateway`
3. Record the UTC timestamps printed before and after the chaos action.
4. Observe and record from the outputs:
   - **Locust**: total requests, failure count, and HTTP status codes during the disruption window.
   - **Grafana**: changes in `gateway_requests_total`, `gateway_rejections_total`, `gateway_workers_connected`, and latency panels.
   - **Agent and Gateway logs**: disconnect detection time, reconnect backoff attempts, and timestamp when the worker re-registers and resumes serving.
5. Compute recovery time as the elapsed duration between the disruption start timestamp and the first successful completion after reconnection.
