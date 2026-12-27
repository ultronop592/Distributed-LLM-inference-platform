const MAX_ATTEMPTS = 25;
const WINDOW_MS = 5 * 60 * 1000;

const failures = new Map<string, number[]>();

export function clientKey(forwardedFor: string | null, scope?: string): string {
    const base = !forwardedFor
        ? "local"
        : forwardedFor.split(",")[0]?.trim() || "local";
    return scope ? `${base}:${scope}` : base;
}

function prune(timestamps: number[], now: number): number[] {
    return timestamps.filter((ts) => now - ts < WINDOW_MS);
}

export function checkLimit(key: string): number | null {
    const now = Date.now();
    const recent = prune(failures.get(key) ?? [], now);
    if (recent.length === 0) {
        failures.delete(key);
        return null;
    }
    failures.set(key, recent);
    if (recent.length < MAX_ATTEMPTS) {
        return null;
    }
    const retryAfterMs = recent[0] + WINDOW_MS - now;
    return Math.max(1, Math.ceil(retryAfterMs / 1000));
}

export function recordFailure(key: string): void {
    const now = Date.now();
    const recent = prune(failures.get(key) ?? [], now);
    recent.push(now);
    failures.set(key, recent);
}

export function resetLimit(key: string): void {
    failures.delete(key);
}
