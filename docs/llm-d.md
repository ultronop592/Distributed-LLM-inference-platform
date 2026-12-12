# llm-d Routing Layer

**Status:** Written, not validated. Nothing in this document has been executed or tested on a cluster.

## Role in CloudScale AI

`llm-d` is an alternative Kubernetes-native routing layer placed directly in front of vLLM replicas for routing benchmarks. The CloudScale FastAPI gateway is **not** in that request path.

## Extracted Documentation Details

- **llm-d release / branch:** `release-1.0` (`github.com/llm-d/llm-d`)
- **Gateway API CRDs:** `v1.6.0` (or `v1.5.x+`)
- **Gateway API Inference Extension (GAIE) CRDs:** `v1.5.0` (`inference.networking.k8s.io/v1` for `InferencePool`)
- **Required Kubernetes version:** `>= 1.29` (`1.33.0+` recommended for multi-node/sidecar init containers; Envoy AI Gateway requires `>= 1.32`)
- **Supported Gateway implementations:**
  - **Istio** (primary/default, e.g., `v1.29.x` with `pilot.env.ENABLE_GATEWAY_API_INFERENCE_EXTENSION=true`)
  - **kgateway / AgentGateway** (`v2.3.3+`)
  - **Envoy AI Gateway**

## Prerequisites

- Kubernetes cluster (`>= 1.29`) with `kubectl` configured
- Helm v3+
- Gateway API CRDs + Gateway API Inference Extension CRDs installed
- Supported Gateway controller (e.g., Istio with Inference Extension enabled)
- Hugging Face token (`HF_TOKEN`) in a Kubernetes Secret (`llm-d-hf-token`) for Level B

## Level A: Inference Simulator (No GPU)

1. Install Gateway API CRDs:
   ```bash
   kubectl apply --server-side -f "https://github.com/kubernetes-sigs/gateway-api/releases/download/v1.6.0/standard-install.yaml"
   ```
2. Install Gateway API Inference Extension CRDs:
   ```bash
   kubectl apply --server-side -f "https://github.com/kubernetes-sigs/gateway-api-inference-extension/releases/download/v1.5.0/manifests.yaml"
   ```
3. Clone `llm-d/llm-d` (`release-1.0`) and source `guides/env.sh` to resolve pinned chart and `llm-d-inference-sim` image versions (`TBD` until verified in cluster).
4. Deploy the `llm-d-inference-sim` pods (CPU-only vLLM simulator), the `InferencePool` (`infrastructure/llm-d/inference-pool.yaml`), and the Endpoint Picker (EPP).

## Level B: Real vLLM Pods (GPU Required)

1. Complete CRD and Gateway setup from Level A.
2. Create the `llm-d-hf-token` Secret containing `HF_TOKEN`.
3. Deploy GPU-backed vLLM pods matching the `InferencePool` label selector.
4. Install the `llm-d` router / EPP Helm chart in standalone or Gateway mode (`ROUTER_STANDALONE_CHART`, `ROUTER_CHART_VERSION` from `guides/env.sh`, currently `TBD`).
5. Run routing benchmarks directly against the Inference Gateway endpoint.

## Risks and Open Questions

- **k3s single-GPU constraint:** On a single 4 GB RTX 2050, multiple vLLM replicas share one GPU, so Level B tests validate routing logic rather than horizontal throughput.
- **CRD / Gateway compatibility:** Istio/Envoy `ext_proc` integration requires a compatible Kubernetes and Gateway API version.
- **Open questions (TBD):** Exact pinned `llm-d-inference-sim` container image tag and `ROUTER_CHART_VERSION` from `guides/env.sh` in `release-1.0`.
