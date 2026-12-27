import argparse
import os
import statistics
import sys
import tempfile
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


def percentile(sorted_values: list[float], pct: float) -> float:
    if not sorted_values:
        return 0.0
    idx = int(round((pct / 100.0) * (len(sorted_values) - 1)))
    idx = max(0, min(len(sorted_values) - 1, idx))
    return sorted_values[idx]


def run_benchmark(label: str, count: int, fn) -> dict:
    latencies_ms: list[float] = []
    errors = 0
    started = time.perf_counter()
    for _ in range(count):
        t0 = time.perf_counter()
        try:
            ok = fn()
        except Exception:
            ok = False
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        latencies_ms.append(elapsed_ms)
        if not ok:
            errors += 1
    total_s = max(1e-6, time.perf_counter() - started)
    latencies_ms.sort()
    return {
        "endpoint": label,
        "requests": count,
        "errors": errors,
        "rps": count / total_s,
        "p50": statistics.median(latencies_ms) if latencies_ms else 0.0,
        "p95": percentile(latencies_ms, 95.0),
        "p99": percentile(latencies_ms, 99.0),
    }


def start_mock_worker(client, worker_token: str, model: str):
    stop_event = threading.Event()
    ws_holder = []

    def worker_loop():
        with client.websocket_connect(
            "/workers/connect",
            headers={"Authorization": f"Bearer {worker_token}"},
        ) as ws:
            ws_holder.append(ws)
            ws.send_json(
                {
                    "type": "hello",
                    "name": "bench-worker",
                    "models": [model],
                    "max_concurrency": 64,
                }
            )
            while not stop_event.is_set():
                try:
                    msg = ws.receive_json()
                except Exception:
                    break
                if msg.get("type") != "request":
                    continue
                req_id = msg["request_id"]
                stream = bool((msg.get("body") or {}).get("stream"))
                if stream:
                    ws.send_json({"type": "response_start", "request_id": req_id, "status": 200})
                    ws.send_json(
                        {
                            "type": "response_chunk",
                            "request_id": req_id,
                            "data": 'data: {"choices":[{"delta":{"content":"ok"}}]}\n\n',
                        }
                    )
                    ws.send_json(
                        {
                            "type": "response_chunk",
                            "request_id": req_id,
                            "data": "data: [DONE]\n\n",
                        }
                    )
                    ws.send_json(
                        {
                            "type": "response_end",
                            "request_id": req_id,
                            "prompt_tokens": 8,
                            "completion_tokens": 2,
                        }
                    )
                else:
                    ws.send_json({"type": "response_start", "request_id": req_id, "status": 200})
                    ws.send_json(
                        {
                            "type": "response_chunk",
                            "request_id": req_id,
                            "data": '{"id":"bench","choices":[{"message":{"content":"ok"}}],"usage":{"prompt_tokens":8,"completion_tokens":2}}',
                        }
                    )
                    ws.send_json(
                        {
                            "type": "response_end",
                            "request_id": req_id,
                            "prompt_tokens": 8,
                            "completion_tokens": 2,
                        }
                    )

    t = threading.Thread(target=worker_loop, daemon=True)
    t.start()
    time.sleep(0.15)

    def stop():
        stop_event.set()
        if ws_holder:
            try:
                ws_holder[0].close()
            except Exception:
                pass
        t.join(timeout=2.0)

    return stop


def print_table(rows: list[dict]) -> None:
    print(f"{'Endpoint':<34} | {'Req':>5} | {'Err':>4} | {'Req/s':>8} | {'p50 ms':>7} | {'p95 ms':>7} | {'p99 ms':>7}")
    print("-" * 88)
    for r in rows:
        print(
            f"{r['endpoint']:<34} | {r['requests']:>5} | {r['errors']:>4} | "
            f"{r['rps']:>8.1f} | {r['p50']:>7.2f} | {r['p95']:>7.2f} | {r['p99']:>7.2f}"
        )


def main() -> int:
    parser = argparse.ArgumentParser(description="Benchmark CloudScale FastAPI gateway endpoints.")
    parser.add_argument("-n", "--requests", type=int, default=100, help="Requests per benchmark")
    parser.add_argument("--model", default="Qwen/Qwen2.5-0.5B-Instruct", help="Model name")
    args = parser.parse_args()

    with tempfile.TemporaryDirectory() as tmpdir:
        db_path = os.path.join(tmpdir, "bench.db")
        os.environ["DATABASE_URL"] = f"sqlite:///{db_path}"
        os.environ["ADMIN_TOKEN"] = "bench-admin-token"
        os.environ["WORKER_TOKEN"] = "bench-worker-token"
        os.environ["RATE_LIMIT_PER_MIN"] = "100000"
        os.environ["DIRECT_FALLBACK"] = "false"

        from fastapi.testclient import TestClient
        from app import keycache
        from app.main import app, limiter

        limiter.hits.clear()
        limiter.limit = 100000
        keycache.clear()

        with TestClient(app) as client:
            key_res = client.post(
                "/api/keys",
                headers={"Authorization": "Bearer bench-admin-token"},
                json={"name": "bench-key"},
            )
            if key_res.status_code != 200:
                print(f"Failed to create benchmark key: {key_res.status_code} {key_res.text}")
                return 1
            api_key = key_res.json()["key"]
            auth_headers = {"Authorization": f"Bearer {api_key}"}

            stop_worker = start_mock_worker(client, "bench-worker-token", args.model)
            try:
                rows = [
                    run_benchmark(
                        "GET /livez",
                        args.requests,
                        lambda: client.get("/livez").status_code == 200,
                    ),
                    run_benchmark(
                        "GET /v1/models (KeyCache)",
                        args.requests,
                        lambda: client.get("/v1/models", headers=auth_headers).status_code == 200,
                    ),
                    run_benchmark(
                        "POST /v1/chat/completions (JSON)",
                        args.requests,
                        lambda: client.post(
                            "/v1/chat/completions",
                            headers=auth_headers,
                            json={
                                "model": args.model,
                                "messages": [{"role": "user", "content": "hi"}],
                                "stream": False,
                            },
                        ).status_code
                        == 200,
                    ),
                    run_benchmark(
                        "POST /v1/chat/completions (SSE)",
                        args.requests,
                        lambda: client.post(
                            "/v1/chat/completions",
                            headers=auth_headers,
                            json={
                                "model": args.model,
                                "messages": [{"role": "user", "content": "hi"}],
                                "stream": True,
                            },
                        ).status_code
                        == 200,
                    ),
                ]
            finally:
                stop_worker()

            print_table(rows)
            if any(r["errors"] > 0 for r in rows):
                return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
