export type Worker = {
    id: string;
    name: string;
    models: string[];
    max_concurrency: number;
    inflight: number;
    running: number;
    waiting: number;
    kv_cache_usage: number;
    connected_at: number;
};

export type ApiKey = {
    id: number;
    name: string;
    prefix: string;
    created_at: number;
    revoked_at: number | null;
};

export type UsageRow = {
    id: number;
    name: string;
    prefix: string;
    requests: number;
    prompt_tokens: number;
    completion_tokens: number;
};

export type DashboardData = {
    gatewayOnline: boolean;
    inference: string;
    workers: Worker[];
    keys: ApiKey[];
    usage: UsageRow[];
    error?: string;
};

export type MetricSample = {
    name: string;
    labels: string;
    value: string;
};

export type TelemetryData = {
    gatewayOnline: boolean;
    livezStatus: string;
    healthzStatus: string;
    metricsConfigured: boolean;
    metricsError?: string;
    metrics: MetricSample[];
    workers: Worker[];
    usage: UsageRow[];
    error?: string;
};

export function baseUrl(): string {
    return process.env.GATEWAY_URL ?? "http://localhost:8080";
}

export async function gateway(path: string, init: RequestInit = {}): Promise<Response> {
    const token = process.env.ADMIN_TOKEN;
    if (!token) {
        throw new Error("ADMIN_TOKEN is not set");
    }
    return fetch(`${baseUrl()}${path}`, {
        ...init,
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
        headers: {
            ...(init.headers ?? {}),
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        },
    });
}

async function getJson<T>(path: string): Promise<T> {
    const response = await gateway(path);
    if (!response.ok) {
        throw new Error(`${path} returned ${response.status}`);
    }
    return (await response.json()) as T;
}

export async function loadDashboard(): Promise<DashboardData> {
    try {
        const [workers, keys, usage, health] = await Promise.all([
            getJson<{ workers: Worker[] }>("/api/workers"),
            getJson<{ keys: ApiKey[] }>("/api/keys"),
            getJson<{ usage: UsageRow[] }>("/api/usage"),
            fetch(`${baseUrl()}/healthz`, { cache: "no-store", signal: AbortSignal.timeout(20000) }),
        ]);
        const healthBody = (await health.json().catch(() => ({}))) as { status?: string };
        return {
            gatewayOnline: true,
            inference: healthBody.status ?? "unknown",
            workers: workers.workers,
            keys: keys.keys,
            usage: usage.usage,
        };
    } catch (error) {
        return {
            gatewayOnline: false,
            inference: "unknown",
            workers: [],
            keys: [],
            usage: [],
            error: error instanceof Error ? error.message : "Gateway unreachable",
        };
    }
}

function parsePrometheusText(text: string): MetricSample[] {
    const samples: MetricSample[] = [];
    for (const rawLine of text.split("\n")) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;
        const braceStart = line.indexOf("{");
        const braceEnd = line.lastIndexOf("}");
        if (braceStart !== -1 && braceEnd > braceStart) {
            const name = line.slice(0, braceStart);
            const labels = line.slice(braceStart + 1, braceEnd);
            const value = line.slice(braceEnd + 1).trim().split(/\s+/)[0] ?? "";
            samples.push({ name, labels, value });
        } else {
            const parts = line.split(/\s+/);
            if (parts.length >= 2) {
                samples.push({ name: parts[0], labels: "", value: parts[1] });
            }
        }
    }
    return samples;
}

export async function loadTelemetry(): Promise<TelemetryData> {
    try {
        const [workers, usage, livezRes, healthzRes] = await Promise.all([
            getJson<{ workers: Worker[] }>("/api/workers"),
            getJson<{ usage: UsageRow[] }>("/api/usage"),
            fetch(`${baseUrl()}/livez`, { cache: "no-store", signal: AbortSignal.timeout(10000) }),
            fetch(`${baseUrl()}/healthz`, { cache: "no-store", signal: AbortSignal.timeout(10000) }),
        ]);

        const livezBody = (await livezRes.json().catch(() => ({}))) as { status?: string };
        const healthzBody = (await healthzRes.json().catch(() => ({}))) as { status?: string };

        const metricsToken = process.env.METRICS_TOKEN;
        let metrics: MetricSample[] = [];
        let metricsConfigured = false;
        let metricsError: string | undefined;

        if (metricsToken) {
            metricsConfigured = true;
            const metricsRes = await fetch(`${baseUrl()}/metrics`, {
                cache: "no-store",
                signal: AbortSignal.timeout(10000),
                headers: { Authorization: `Bearer ${metricsToken}` },
            });
            if (metricsRes.ok) {
                metrics = parsePrometheusText(await metricsRes.text());
            } else {
                metricsError = `/metrics returned ${metricsRes.status}`;
            }
        }

        return {
            gatewayOnline: true,
            livezStatus: livezBody.status ?? String(livezRes.status),
            healthzStatus: healthzBody.status ?? String(healthzRes.status),
            metricsConfigured,
            metricsError,
            metrics,
            workers: workers.workers,
            usage: usage.usage,
        };
    } catch (error) {
        return {
            gatewayOnline: false,
            livezStatus: "unreachable",
            healthzStatus: "unreachable",
            metricsConfigured: false,
            metrics: [],
            workers: [],
            usage: [],
            error: error instanceof Error ? error.message : "Gateway unreachable",
        };
    }
}
