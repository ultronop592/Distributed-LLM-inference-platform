#!/usr/bin/env bash
set -u

PASS_COUNT=0
FAIL_COUNT=0
SKIP_COUNT=0

check() {
  local name="$1"
  shift
  if "$@"; then
    echo "PASS $name"
    PASS_COUNT=$((PASS_COUNT + 1))
  else
    echo "FAIL $name"
    FAIL_COUNT=$((FAIL_COUNT + 1))
  fi
}

skip() {
  local name="$1"
  echo "SKIP $name"
  SKIP_COUNT=$((SKIP_COUNT + 1))
}

run_gateway_tests() {
  (cd control-plane && .venv/bin/python -m pytest -q >/dev/null 2>&1)
}

run_frontend_lint() {
  (cd frontend && npm run lint >/dev/null 2>&1)
}

run_frontend_build() {
  (cd frontend && npm run build >/dev/null 2>&1)
}

run_helm_template_check() {
  local rendered
  rendered=$(helm template cloudscale infrastructure/helm/cloudscale) || return 1
  grep -q "runtimeClassName" <<< "$rendered" && grep -q "METRICS_TOKEN" <<< "$rendered"
}

run_compose_check() {
  local file="$1"
  ADMIN_TOKEN=dummy \
  WORKER_TOKEN=dummy \
  METRICS_TOKEN=dummy \
  DATABASE_URL=postgresql://dummy:dummy@localhost:5432/dummy \
  DASHBOARD_PASSWORD=dummy \
  SESSION_SECRET=dummy_secret_at_least_32_characters_long \
  GRAFANA_ADMIN_PASSWORD=dummy \
  PROMETHEUS_IMAGE=prom/prometheus:latest \
  GRAFANA_IMAGE=grafana/grafana:latest \
  GATEWAY_URL=ws://localhost:8080/workers/connect \
  docker compose -f "$file" config -q >/dev/null 2>&1
}

run_bash_syntax_all() {
  local f
  while IFS= read -r f; do
    bash -n "$f" || return 1
  done < <(find . -name "*.sh" -not -path "*/.git/*" -not -path "*/node_modules/*" -not -path "*/.venv/*" | sort)
}

run_secret_scan() {
  ! git grep -n -E "neon\.tech|npg_[A-Za-z0-9]+|csk_[A-Za-z0-9_-]{20,}" >/dev/null 2>&1
}

run_deliverables_check() {
  local files=(
    control-plane/app/keycache.py
    control-plane/app/workers.py
    control-plane/app/metrics.py
    control-plane/app/auth.py
    control-plane/app/main.py
    control-plane/tests/conftest.py
    control-plane/tests/test_strategies.py
    control-plane/tests/test_auto_routing.py
    control-plane/tests/test_models_endpoint.py
    control-plane/tests/test_keycache.py
    frontend/lib/login-limiter.ts
    frontend/app/api/login/route.ts
    frontend/.env.example
    infrastructure/helm/cloudscale/values.yaml
    infrastructure/helm/cloudscale/templates/gateway.yaml
    infrastructure/docker/compose.yaml
    load-testing/locustfile.py
    load-testing/run_matrix.sh
    load-testing/summarize.py
    chaos/chaos_compose.sh
    docs/chaos.md
    docs/benchmarks.md
    docs/llm-d.md
    docs/sources.md
    infrastructure/llm-d/inference-pool.yaml
    infrastructure/docker/compose.worker.yaml
    infrastructure/aws/bootstrap-gpu-node.sh
    docs/aws-session.md
    render.yaml
    control-plane/Dockerfile
    docs/deploy-render.md
    .github/workflows/ci.yml
    docs/architecture.md
    docs/security.md
    docs/decisions/002-worker-protocol.md
    docs/decisions/003-postgresql.md
    docs/decisions/004-dashboard-auth.md
    docs/decisions/007-routing-strategies.md
    docs/decisions/008-key-cache.md
    README.md
    PLAN.md
    docs/versions.md
    scripts/verify_local.sh
  )
  local f
  for f in "${files[@]}"; do
    [ -f "$f" ] || { echo "Missing: $f" >&2; return 1; }
  done
}

check "gateway-tests" run_gateway_tests
check "worker-agent-py_compile" python3 -m py_compile worker-agent/agent.py

if command -v npm >/dev/null 2>&1; then
  check "frontend-lint" run_frontend_lint
  check "frontend-build" run_frontend_build
else
  skip "frontend-lint"
  skip "frontend-build"
fi

if command -v helm >/dev/null 2>&1; then
  check "helm-lint" helm lint infrastructure/helm/cloudscale
  check "helm-template" run_helm_template_check
else
  skip "helm-lint"
  skip "helm-template"
fi

if command -v docker >/dev/null 2>&1; then
  check "compose-main" run_compose_check infrastructure/docker/compose.yaml
  check "compose-worker" run_compose_check infrastructure/docker/compose.worker.yaml
else
  skip "compose-main"
  skip "compose-worker"
fi

check "bash-syntax" run_bash_syntax_all
check "secret-scan" run_secret_scan
check "deliverables-present" run_deliverables_check

echo "SUMMARY: pass=$PASS_COUNT fail=$FAIL_COUNT skip=$SKIP_COUNT"
if [ "$FAIL_COUNT" -gt 0 ]; then
  exit 1
fi
