import time

from prometheus_client import CollectorRegistry, Counter, Gauge, Histogram
from prometheus_client.core import GaugeMetricFamily

REGISTRY = CollectorRegistry()

REQUESTS = Counter(
    "gateway_requests_total",
    "Chat completion requests by status code at response start",
    ["status"],
    registry=REGISTRY,
)
REJECTIONS = Counter(
    "gateway_rejections_total",
    "Rejected requests by reason",
    ["reason"],
    registry=REGISTRY,
)
TOKENS = Counter(
    "gateway_tokens_total",
    "Tokens reported by workers",
    ["kind"],
    registry=REGISTRY,
)
AUTO_ROUTE = Counter(
    "gateway_auto_route_total",
    "Auto-routed requests by target tier",
    ["target"],
    registry=REGISTRY,
)
QUEUE_DEPTH = Gauge(
    "gateway_queue_depth",
    "Requests waiting for a free worker slot",
    registry=REGISTRY,
)
QUEUE_WAIT = Histogram(
    "gateway_queue_wait_seconds",
    "Time spent waiting for a free worker slot",
    buckets=(0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5),
    registry=REGISTRY,
)
TTFC = Histogram(
    "gateway_time_to_first_chunk_seconds",
    "Time from request arrival to the first streamed chunk",
    buckets=(0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30),
    registry=REGISTRY,
)
TOTAL = Histogram(
    "gateway_request_duration_seconds",
    "Time from request arrival to the end of the response",
    buckets=(0.1, 0.25, 0.5, 1, 2, 5, 10, 30, 60, 120),
    registry=REGISTRY,
)


class Timer:
    def __init__(self):
        self.started = time.perf_counter()
        self.first_seen = False

    def first_chunk(self):
        if not self.first_seen:
            self.first_seen = True
            TTFC.observe(time.perf_counter() - self.started)

    def finish(self):
        TOTAL.observe(time.perf_counter() - self.started)


class WorkerCollector:
    def __init__(self, get_registry):
        self.get_registry = get_registry

    def collect(self):
        workers = list(self.get_registry().workers.values())
        connected = GaugeMetricFamily("gateway_workers_connected", "Connected GPU workers")
        connected.add_metric([], len(workers))
        yield connected
        specs = (
            ("gateway_worker_inflight", "Requests in flight per worker", lambda w: len(w.inflight)),
            ("gateway_worker_max_concurrency", "Concurrency limit per worker", lambda w: w.max_concurrency),
            ("gateway_worker_running", "Requests running on the worker's engine", lambda w: w.running),
            ("gateway_worker_waiting", "Requests waiting in the worker's engine", lambda w: w.waiting),
            ("gateway_worker_kv_cache_usage", "KV cache usage fraction", lambda w: w.kv_cache_usage),
        )
        for name, help_text, getter in specs:
            family = GaugeMetricFamily(name, help_text, labels=["worker", "worker_id"])
            for worker in workers:
                family.add_metric([worker.name, worker.id], float(getter(worker)))
            yield family
