import { redirect } from "next/navigation";

import AutoRefresh from "@/components/auto-refresh";
import SiteHeader from "@/components/site-header";
import { loadTelemetry } from "@/lib/gateway";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function TelemetryPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const data = await loadTelemetry();

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#111113] text-zinc-950 dark:text-zinc-50 flex flex-col">
      <SiteHeader
        active="telemetry"
        authed={true}
        userLabel={session.name}
        rightSlot={
          <div className="hidden lg:block">
            <AutoRefresh seconds={5} />
          </div>
        }
      />

      <main className="flex-1 w-full px-6 sm:px-10 lg:px-14 py-8 sm:py-10 space-y-10">
        <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              OBSERVABILITY &amp; PROBES
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white mt-1">
              Gateway Health &amp; Prometheus Metrics
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
              Live status from <code className="font-mono">/livez</code>, <code className="font-mono">/healthz</code>, <code className="font-mono">/api/workers</code>, and <code className="font-mono">/metrics</code>.
            </p>
          </div>
          <div className="lg:hidden">
            <AutoRefresh seconds={5} />
          </div>
        </div>

        {/* External Observability Links */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <a
            href="http://localhost:3001"
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-3 py-1.5 font-mono text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
          >
            Grafana (:3001) -&gt;
          </a>
          <a
            href="http://localhost:9090"
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-3 py-1.5 font-mono text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
          >
            Prometheus (:9090) -&gt;
          </a>
        </div>

        {/* Probe Status Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-4 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-[#18181b] divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 dark:divide-zinc-800 overflow-hidden">
          <div className="p-5 space-y-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              GET /livez
            </span>
            <div className="font-mono text-xl font-bold text-zinc-950 dark:text-white">
              {data.livezStatus}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Kubernetes liveness probe</p>
          </div>
          <div className="p-5 space-y-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              GET /healthz
            </span>
            <div className="font-mono text-xl font-bold text-zinc-950 dark:text-white">
              {data.healthzStatus}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Worker-aware readiness check</p>
          </div>
          <div className="p-5 space-y-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Workers Connected
            </span>
            <div className="font-mono text-xl font-bold text-zinc-950 dark:text-white tabular-nums">
              {data.workers.length}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Outbound WebSocket sessions</p>
          </div>
          <div className="p-5 space-y-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Prometheus Samples
            </span>
            <div className="font-mono text-xl font-bold text-zinc-950 dark:text-white tabular-nums">
              {data.metrics.length}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {data.metricsConfigured ? "METRICS_TOKEN active" : "METRICS_TOKEN not set"}
            </p>
          </div>
        </div>

        {/* Per-Key Usage Summary */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-zinc-950 dark:text-white">Per-Key Usage Summary</h2>
            <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">GET /api/usage</span>
          </div>
          <div className="bg-white dark:bg-[#18181b] rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-zinc-50 dark:bg-[#141417] border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 uppercase">
                  <tr>
                    <th className="py-3 px-4">Key</th>
                    <th className="py-3 px-4">Prefix</th>
                    <th className="py-3 px-4 text-right">Requests</th>
                    <th className="py-3 px-4 text-right">Prompt Tokens</th>
                    <th className="py-3 px-4 text-right">Completion Tokens</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                  {data.usage.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 px-4 text-center text-zinc-500 dark:text-zinc-400">
                        No usage recorded yet.
                      </td>
                    </tr>
                  ) : (
                    data.usage.map((u) => (
                      <tr key={u.id}>
                        <td className="py-2.5 px-4 font-semibold text-zinc-950 dark:text-zinc-100">{u.name}</td>
                        <td className="py-2.5 px-4 text-zinc-500 dark:text-zinc-400">{u.prefix}...</td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{u.requests}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{u.prompt_tokens}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{u.completion_tokens}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Prometheus /metrics Table */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-zinc-950 dark:text-white">Prometheus Scrape Output</h2>
            <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">GET /metrics</span>
          </div>

          {!data.metricsConfigured ? (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-6 text-sm text-zinc-600 dark:text-zinc-400">
              Set <code className="font-mono bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">METRICS_TOKEN</code> in{" "}
              <code className="font-mono bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">frontend/.env.local</code>{" "}
              matching the gateway&apos;s <code className="font-mono bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">METRICS_TOKEN</code> to view live Prometheus counters and histograms here.
            </div>
          ) : data.metricsError ? (
            <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-5 text-sm text-rose-800 dark:text-rose-200">
              {data.metricsError}
            </div>
          ) : (
            <div className="bg-white dark:bg-[#18181b] rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
              <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="sticky top-0 bg-zinc-50 dark:bg-[#141417] border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 uppercase">
                    <tr>
                      <th className="py-3 px-4">Metric</th>
                      <th className="py-3 px-4">Labels</th>
                      <th className="py-3 px-4 text-right">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                    {data.metrics.map((m, idx) => (
                      <tr key={`${m.name}-${idx}`} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40">
                        <td className="py-2.5 px-4 font-semibold text-zinc-950 dark:text-zinc-100">{m.name}</td>
                        <td className="py-2.5 px-4 text-zinc-500 dark:text-zinc-400">{m.labels || "—"}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-zinc-900 dark:text-zinc-200">{m.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
