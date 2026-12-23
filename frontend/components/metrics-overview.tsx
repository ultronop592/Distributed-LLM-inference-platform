import type { ApiKey, UsageRow, Worker } from "@/lib/gateway";

function formatNumber(num: number): string {
  return new Intl.NumberFormat("en-US").format(num);
}

export default function MetricsOverview({
  workers,
  keys,
  usage,
}: {
  workers: Worker[];
  keys: ApiKey[];
  usage: UsageRow[];
}) {
  const totalInflight = workers.reduce((acc, w) => acc + (w.inflight || 0), 0);
  const totalConcurrency = workers.reduce((acc, w) => acc + (w.max_concurrency || 0), 0);
  const activeKeysCount = keys.filter((k) => k.revoked_at === null).length;
  const totalTokens = usage.reduce(
    (acc, u) => acc + (u.prompt_tokens || 0) + (u.completion_tokens || 0),
    0
  );
  const totalRequests = usage.reduce((acc, u) => acc + (u.requests || 0), 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-[#18181b] divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 dark:divide-zinc-800 overflow-hidden">
      <div className="p-5 space-y-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          GPU Workers
        </span>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white font-mono tabular-nums">
            {workers.length}
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            online {totalConcurrency > 0 ? `(${totalConcurrency} slots)` : ""}
          </span>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {workers.length > 0 ? "Outbound WebSocket active" : "Waiting for worker"}
        </p>
      </div>

      <div className="p-5 space-y-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          In-Flight Load
        </span>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white font-mono tabular-nums">
            {totalInflight}
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">active streams</span>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Bounded queue telemetry</p>
      </div>

      <div className="p-5 space-y-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Active API Keys
        </span>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white font-mono tabular-nums">
            {activeKeysCount}
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">of {keys.length} total</span>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">SHA-256 hashed at rest</p>
      </div>

      <div className="p-5 space-y-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Tokens Metered
        </span>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white font-mono tabular-nums">
            {formatNumber(totalTokens)}
          </span>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Across {formatNumber(totalRequests)} requests
        </p>
      </div>
    </div>
  );
}
