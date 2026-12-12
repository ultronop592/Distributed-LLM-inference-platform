# AWS GPU Worker Session Runbook

**Status:** Written, not validated.

> **Note:** All GPU memory fractions (`0.35`, `0.45`) and concurrency limits (`MAX_CONCURRENCY_SMALL=16`, `MAX_CONCURRENCY_LARGE=8`) in `infrastructure/docker/compose.worker.yaml` are untuned starting points.
>
> **Cost:** Look up the current price on the AWS pricing page for your region.

## 1. Before Launch
- Request a GPU vCPU quota increase (e.g., G and VT instances) in AWS Service Quotas if your account limit is zero.
- Set up AWS Billing budget alerts before launching any GPU instance.
- Check your AWS credit terms and expiry date in AWS Billing.

## 2. Launch
- Instance type: `g4dn.xlarge`
- OS image: Choose an Ubuntu image in the EC2 console that already includes an NVIDIA driver (verify with `nvidia-smi` after SSH; no AMI ID is hardcoded here).
- Confirm the root EBS disk size is large enough for Docker images and Hugging Face model weights before launching.
- Set **Shutdown behavior** to **Stop**.

## 3. Network
- Security Group: allow **no inbound rules** except SSH from your own IP address (or use AWS Systems Manager Session Manager with zero inbound ports).
- **Never** open ports `8000` or `8080` to the internet; the worker agents connect outbound over WebSockets (`wss://`).

## 4. Auto-Stop Safety Timer
Immediately after logging in via SSH, schedule an automatic shutdown so the instance cannot stay running if you forget:
```bash
sudo shutdown -h +180
```

## 5. Setup
1. Clone the repository and run the bootstrap script:
   ```bash
   ./infrastructure/aws/bootstrap-gpu-node.sh
   ```
2. Log out and log back in so the `docker` group membership takes effect.
3. Create the Compose `.env` file directly on the server by typing `GATEWAY_URL`, `WORKER_TOKEN`, and any overrides there (never commit it).
4. Start both small and large worker profiles:
   ```bash
   docker compose -f infrastructure/docker/compose.worker.yaml --profile small --profile large up -d
   ```

## 6. Checks
- Confirm both `agent-small` and `agent-large` logs report `connected`.
- Confirm the gateway's `GET /api/workers` endpoint lists both `aws-small` and `aws-large`.

## 7. Experiments Table

| Experiment | Script / Env | Purpose |
|---|---|---|
| Load matrix | `load-testing/run_matrix.sh` | Run Locust across `USERS="1 10 25 50"` against the gateway |
| Summarize results | `python3 load-testing/summarize.py` | Format `load-testing/results/*_stats.csv` into a Markdown table |
| Chaos recovery | `chaos/chaos_compose.sh` (adapted to `-f infrastructure/docker/compose.worker.yaml`) | Measure agent/vLLM kill and recovery times |
| Routing strategy comparison | `ROUTING_STRATEGY` (`least_loaded`, `round_robin`, `random`) | Compare p50/p95 latency and failure rates across strategies |
| Auto routing | `AUTO_SMALL_MODEL=Qwen/Qwen2.5-0.5B-Instruct`, `AUTO_LARGE_MODEL=Qwen/Qwen2.5-1.5B-Instruct-AWQ`, `PROMPT_KIND=short|long` | Verify short vs. long prompt routing |

## 8. Teardown Checklist
1. Stop or terminate the EC2 instance.
2. Delete any unused EBS volumes and snapshots.
3. Release any unused Elastic IPs.
4. Confirm zero unexpected charges or active resources in AWS Billing.
