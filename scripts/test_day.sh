#!/usr/bin/env bash
set -u
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_DIR="$ROOT/infrastructure/docker"
DC="docker compose --project-directory $COMPOSE_DIR -f $COMPOSE_DIR/compose.yaml"
GW="http://localhost:8080"
MODEL="Qwen/Qwen2.5-0.5B-Instruct"
ADMIN_TOKEN="$(cat "$HOME/.cloudscale_admin" 2>/dev/null)"
METRICS_TOKEN="$(cat "$COMPOSE_DIR/secrets/metrics_token" 2>/dev/null)"
PASS=0
FAIL=0
KEY=""
KEY_ID=""

if [ "${USE_SQLITE:-0}" = "1" ]; then
  export DATABASE_URL="sqlite:////tmp/cloudscale-test.db"
fi

check() {
  local name="$1"
  shift
  if "$@" >/tmp/td_out 2>&1; then
    echo "PASS $name"
    PASS=$((PASS + 1))
  else
    echo "FAIL $name"
    tail -3 /tmp/td_out | sed 's/^/     /'
    FAIL=$((FAIL + 1))
  fi
}

code() { curl -s -o /dev/null -m 30 -w "%{http_code}" "$@"; }
admin() { curl -s -m 30 -H "Authorization: Bearer $ADMIN_TOKEN" "$@"; }
body() { printf '{"model":"%s","messages":[{"role":"user","content":"%s"}],"max_tokens":%s,"stream":%s}' "$MODEL" "$1" "$2" "$3"; }
post() { curl -s -m "${TIMEOUT:-120}" "$GW/v1/chat/completions" -H "Authorization: Bearer $1" -H "Content-Type: application/json" -d "$2" "${@:3}"; }
mkkey() { admin -X POST "$GW/api/keys" -H "Content-Type: application/json" -d "{\"name\":\"$1\"}" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['id'], d['key'])"; }
workers() { admin "$GW/api/workers" | python3 -c "import sys,json; print(len(json.load(sys.stdin)['workers']))" 2>/dev/null || echo -1; }
running() { $DC exec -T vllm python3 -c "import urllib.request; t=urllib.request.urlopen('http://127.0.0.1:8000/metrics').read().decode(); print(sum(float(l.split()[-1]) for l in t.splitlines() if l.startswith('vllm:num_requests_running')))"; }

wait_workers() {
  local want="$1" limit="$2" start=$SECONDS
  while [ $((SECONDS - start)) -lt "$limit" ]; do
    if [ "$(workers)" = "$want" ]; then
      echo "$((SECONDS - start))"
      return 0
    fi
    sleep 1
  done
  echo "timeout"
  return 1
}

t_pytest() { (cd "$ROOT/control-plane" && .venv/bin/python -m pytest -q); }
t_docker() { docker info >/dev/null 2>&1; }
t_gpu() { docker run --rm --gpus all ubuntu nvidia-smi -L | grep -q GPU; }
t_services() { test "$($DC ps --status running -q | wc -l)" -ge 6; }
t_agent_log() { $DC logs --tail=300 agent | grep -q "connected worker_id"; }
t_metrics_auth() { curl -s -m 10 -H "Authorization: Bearer $METRICS_TOKEN" "$GW/metrics" | grep -q '^gateway_workers_connected 1.0'; }
t_vllm_hidden() { ! curl -s -m 3 -o /dev/null http://localhost:8000/health; }
t_grafana() { curl -s -m 10 http://localhost:3001/api/health | python3 -c "import sys,json; assert json.load(sys.stdin)['database']=='ok'"; }
t_prom() { curl -s -m 10 http://localhost:9090/api/v1/targets | python3 -c "import sys,json; t=json.load(sys.stdin)['data']['activeTargets']; assert len(t)>=2 and all(x['health']=='up' for x in t)"; }
t_prom_gateway() { curl -s -m 10 -G http://localhost:9090/api/v1/query --data-urlencode 'query=sum(gateway_requests_total)' | python3 -c "import sys,json; r=json.load(sys.stdin)['data']['result']; assert r and float(r[0]['value'][1])>0"; }
t_prom_vllm() { curl -s -m 10 -G http://localhost:9090/api/v1/query --data-urlencode 'query=count({__name__=~"vllm:.*"})' | python3 -c "import sys,json; r=json.load(sys.stdin)['data']['result']; assert r and float(r[0]['value'][1])>0"; }
t_db() { test "$(code "$GW/api/keys" -H "Authorization: Bearer $ADMIN_TOKEN")" = 200; }
t_stream() { post "$KEY" "$(body 'Count from 1 to 5' 40 true)" -N | grep -q 'data: \[DONE\]'; }
t_models() { curl -s -m 10 -H "Authorization: Bearer $KEY" "$GW/v1/models" | grep -q "$MODEL"; }
t_usage() { sleep 2; admin "$GW/api/usage" | python3 -c "import sys,json; rows=[r for r in json.load(sys.stdin)['usage'] if r['name']=='testday']; assert rows and rows[0]['requests']>=2 and rows[0]['completion_tokens']>0"; }
t_retry() { local n503 nra; n503=$(cat /tmp/bp_c_* | grep -c '^503$'); nra=$(grep -il '^retry-after: 1' /tmp/bp_h_* 2>/dev/null | wc -l); test "$n503" -ge 1 -a "$nra" -ge "$n503"; }
t_bench_csv() { python3 -c "import csv,sys; r={x['Name']:x for x in csv.DictReader(open(sys.argv[1]))}['total_stream_time']; assert int(r['Request Count'])>100 and int(r['Failure Count'])==0" "$ROOT/load-testing/results/container_u50_stats.csv"; }

t_revoke() {
  local rid rkey
  read -r rid rkey < <(mkkey testday-revoke)
  test -n "$rkey" || return 1
  test "$(post "$rkey" "$(body hi 5 false)" -o /dev/null -w '%{http_code}')" = 200 || return 1
  test "$(admin -X DELETE "$GW/api/keys/$rid" -o /dev/null -w '%{http_code}')" = 200 || return 1
  test "$(post "$rkey" "$(body hi 5 false)" -o /dev/null -w '%{http_code}')" = 401
}

preflight() {
  check "gateway unit tests" t_pytest
  check "docker reachable" t_docker
  check "GPU visible in Docker" t_gpu
}

up() {
  $DC up -d --build 2>&1 | tail -3
  echo "worker connected after: $(wait_workers 1 300)s"
}

stack() {
  check "six services running" t_services
  check "agent connected" t_agent_log
  check "metrics rejects no token" test "$(code "$GW/metrics")" = 401
  check "metrics with token shows 1 worker" t_metrics_auth
  check "healthz ok" test "$(code "$GW/healthz")" = 200
  check "livez ok" test "$(code "$GW/livez")" = 200
  check "vllm not exposed to host" t_vllm_hidden
  check "frontend login page" test "$(code http://localhost:3000/login)" = 200
  check "grafana healthy" t_grafana
  check "prometheus targets up" t_prom
}

functional() {
  if ! t_db; then
    check "gateway reaches the database" t_db
    echo "STOP: database unreachable. Rerun every step with USE_SQLITE=1 in front, starting with: USE_SQLITE=1 bash scripts/test_day.sh up"
    return 1
  fi
  check "gateway reaches the database" t_db
  read -r KEY_ID KEY < <(mkkey testday)
  check "create API key" test -n "$KEY"
  test -n "$KEY" || return 1
  check "no key returns 401" test "$(code -X POST "$GW/v1/chat/completions" -H 'Content-Type: application/json' -d "$(body hi 5 false)")" = 401
  check "bad key returns 401" test "$(post csk_invalid "$(body hi 5 false)" -o /dev/null -w '%{http_code}')" = 401
  check "chat completion returns 200" test "$(post "$KEY" "$(body 'Say hi' 10 false)" -o /dev/null -w '%{http_code}')" = 200
  check "streaming ends with DONE" t_stream
  check "models endpoint lists the model" t_models
  check "usage counted per key" t_usage
  check "revoked key is rejected at once" t_revoke
}

backpressure() {
  RATE_LIMIT_PER_MIN=100000 MAX_CONCURRENCY=2 $DC up -d gateway agent >/dev/null 2>&1
  echo "worker reconnected after: $(wait_workers 1 90)s"
  read -r KEY_ID KEY < <(mkkey testday-bp)
  test -n "$KEY" || return 1
  rm -f /tmp/bp_c_* /tmp/bp_h_*
  for i in $(seq 1 12); do
    post "$KEY" "$(body 'Write a long story about a dragon.' 300 false)" -o /dev/null -D "/tmp/bp_h_$i" -w '%{http_code}\n' > "/tmp/bp_c_$i" &
  done
  wait
  echo "status counts:"
  cat /tmp/bp_c_* | sort | uniq -c
  check "some requests succeed" test "$(cat /tmp/bp_c_* | grep -c '^200$')" -ge 2
  check "overload returns 503" test "$(cat /tmp/bp_c_* | grep -c '^503$')" -ge 1
  check "every 503 carries Retry-After" t_retry
}

disconnect() {
  local before during after
  if [ "$(wait_workers 1 180)" = "timeout" ]; then
    echo "NOT RUN: no worker connected"
    FAIL=$((FAIL + 1))
    return 1
  fi
  echo "workers before: $(admin "$GW/api/workers" | python3 -c "import sys,json; print([(w['name'], w['inflight'], w['max_concurrency']) for w in json.load(sys.stdin)['workers']])")"
  read -r KEY_ID KEY < <(mkkey testday-dc)
  test -n "$KEY" || return 1
  before=$(running)
  ( TIMEOUT=4 post "$KEY" "$(body 'Write a very long story about a dragon.' 1500 true)" -N -o /tmp/dc_body -w '%{http_code}' > /tmp/dc_status ) &
  sleep 2
  during=$(running)
  wait
  sleep 3
  after=$(running)
  echo "request status: $(cat /tmp/dc_status) body: $(head -c 120 /tmp/dc_body)"
  echo "workers after: $(admin "$GW/api/workers" | python3 -c "import sys,json; print([(w['name'], w['inflight'], w['max_concurrency']) for w in json.load(sys.stdin)['workers']])")"
  echo "vllm running requests: before=$before during=$during after=$after"
  check "GPU stops after client disconnect" test "$before" = "0.0" -a "$during" = "1.0" -a "$after" = "0.0"
}

chaos() {
  local r
  read -r KEY_ID KEY < <(mkkey testday-chaos)
  test -n "$KEY" || return 1
  $DC stop -t 1 agent >/dev/null 2>&1
  r=$(wait_workers 0 30)
  check "worker disappears after agent stop" test "$r" != timeout
  check "request gets 503 while no worker" test "$(post "$KEY" "$(body hi 5 false)" -o /dev/null -w '%{http_code}')" = 503
  $DC start agent >/dev/null 2>&1
  r=$(wait_workers 1 120)
  echo "agent stop -> worker back after: ${r}s"
  check "worker returns after agent stop" test "$r" != timeout
  $DC restart gateway >/dev/null 2>&1
  r=$(wait_workers 1 120)
  echo "gateway restart -> worker back after: ${r}s"
  check "worker returns after gateway restart" test "$r" != timeout
  $DC stop -t 1 vllm >/dev/null 2>&1
  r=$(wait_workers 0 60)
  check "worker disappears after vllm stop" test "$r" != timeout
  $DC start vllm >/dev/null 2>&1
  r=$(wait_workers 1 420)
  echo "vllm stop -> worker back after: ${r}s"
  check "worker returns after vllm stop" test "$r" != timeout
  check "chat works again after recovery" test "$(post "$KEY" "$(body hi 5 false)" -o /dev/null -w '%{http_code}')" = 200
}

bench() {
  RATE_LIMIT_PER_MIN=100000 MAX_CONCURRENCY=64 $DC up -d gateway agent >/dev/null 2>&1
  echo "worker reconnected after: $(wait_workers 1 90)s"
  read -r KEY_ID KEY < <(mkkey testday-bench)
  test -n "$KEY" || return 1
  mkdir -p "$ROOT/load-testing/results"
  API_KEY="$KEY" THINK_MIN=0 THINK_MAX=0 "$ROOT/load-testing/.venv/bin/locust" -f "$ROOT/load-testing/locustfile.py" --headless -u 50 -r 10 -t 60s --host "$GW" --csv "$ROOT/load-testing/results/container_u50" 2>&1 | tail -12
  check "benchmark finished with zero failures" t_bench_csv
  (cd "$ROOT/load-testing" && .venv/bin/python summarize.py 2>&1 | tail -15)
}

metrics_check() {
  check "prometheus has gateway request metrics" t_prom_gateway
  check "prometheus has vllm metrics" t_prom_vllm
}

reset_stack() {
  $DC up -d gateway agent >/dev/null 2>&1
  echo "stack back to default settings"
}

summary() {
  echo "SUMMARY: pass=$PASS fail=$FAIL"
  [ "$FAIL" -eq 0 ]
}

case "${1:-help}" in
  preflight) preflight ;;
  up) up ;;
  stack) stack ;;
  functional) functional ;;
  backpressure) backpressure ;;
  disconnect) disconnect ;;
  chaos) chaos ;;
  bench) bench ;;
  metrics) metrics_check ;;
  reset) reset_stack ;;
  *) echo "usage: test_day.sh preflight|up|stack|functional|backpressure|disconnect|chaos|bench|metrics|reset"; exit 1 ;;
esac
summary
