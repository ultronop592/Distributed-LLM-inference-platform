import Link from "next/link";
import { redirect } from "next/navigation";

import AutoRefresh from "@/components/auto-refresh";
import KeyManager, { type KeyRow } from "@/components/key-manager";
import MetricsOverview from "@/components/metrics-overview";
import SignOut from "@/components/sign-out";
import ThemeToggle from "@/components/theme-toggle";
import { loadDashboard } from "@/lib/gateway";
import { isAuthenticated } from "@/lib/session";

export const dynamic = "force-dynamic";

function formatTime(seconds: number): string {
  if (!seconds) return "—";
  return new Date(seconds * 1000).toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

function percent(value: number): number {
  return Math.round((value || 0) * 100);
}

export default async function DashboardPage() {
  if (!(await isAuthenticated())) {
    redirect("/login");
  }

  const data = await loadDashboard();

  const keyRows: KeyRow[] = data.keys.map((key) => {
    const used = data.usage.find((item) => item.id === key.id);
    return {
      id: key.id,
      name: key.name,
      prefix: key.prefix,
      created: formatTime(key.created_at),
      revoked: key.revoked_at !== null,
      requests: used?.requests ?? 0,
      promptTokens: used?.prompt_tokens ?? 0,
      completionTokens: used?.completion_tokens ?? 0,
    };
  });

  const isGpuOnline = data.inference === "ok";

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#111113] text-zinc-950 dark:text-zinc-50 flex flex-col">
      {/* Full-Width Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#18181b]/95 backdrop-blur-sm border-b border-zinc-200 dark:border-zinc-800">
        <div className="w-full px-6 sm:px-10 lg:px-14 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-md bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h10a4 4 0 004-4 4 4 0 00-4-4 7 7 0 00-13 1 4 4 0 00-1 3z" />
                </svg>
              </span>
              <span className="font-bold text-base tracking-tight text-zinc-950 dark:text-zinc-50">CloudScale AI</span>
            </Link>
            <span className="text-zinc-300 dark:text-zinc-700">/</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Operations Console
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                data.gatewayOnline
                  ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
                  : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  data.gatewayOnline ? "bg-emerald-600 animate-pulse" : "bg-rose-600"
                }`}
              />
              <span className="hidden md:inline">Gateway</span>
              <span>{data.gatewayOnline ? "Online" : "Unreachable"}</span>
            </div>

            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                isGpuOnline
                  ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
                  : "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isGpuOnline ? "bg-emerald-600" : "bg-amber-500"}`} />
              <span className="hidden md:inline">Inference:</span>
              <span>{isGpuOnline ? "GPU Ready" : "Standby"}</span>
            </div>

            <div className="hidden lg:block">
              <AutoRefresh seconds={5} />
            </div>

            <ThemeToggle />
            <SignOut />
          </div>
        </div>
      </header>

      <main className="flex-1 w-full px-6 sm:px-10 lg:px-14 py-8 sm:py-10 space-y-10">
        {/* Console Title Strip */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              CONTROL PLANE TELEMETRY
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white mt-1">
              Cluster &amp; API Key Operations
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Link
              href="/"
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-3 py-1.5 font-medium text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-950 dark:hover:text-white transition-colors"
            >
              Overview
            </Link>
            <a
              href="#workers"
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-3 py-1.5 font-medium text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-950 dark:hover:text-white transition-colors"
            >
              Workers
            </a>
            <a
              href="#api-keys"
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-3 py-1.5 font-medium text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-950 dark:hover:text-white transition-colors"
            >
              API Keys
            </a>
          </div>
        </div>

        {data.error && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 text-sm text-amber-950 dark:text-amber-200 flex items-start gap-3">
            <svg className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div className="space-y-1">
              <p className="font-semibold text-amber-950 dark:text-amber-100">Gateway unreachable</p>
              <p className="text-amber-800 dark:text-amber-300 text-xs sm:text-sm">
                {data.error}. If the control plane is running on a free tier, it may take up to a minute to wake from idle spin-down.
              </p>
            </div>
          </div>
        )}

        <MetricsOverview workers={data.workers} keys={data.keys} usage={data.usage} />

        {/* Workers Section */}
        <section id="workers" className="space-y-4 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold text-zinc-950 dark:text-white tracking-tight">GPU Inference Workers</h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-white dark:bg-[#18181b] text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800">
                  {data.workers.length} active
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Workers connect outbound to <span className="font-mono">/workers/connect</span> and report queue &amp; KV-cache telemetry every 5s.
              </p>
            </div>
            <div className="lg:hidden">
              <AutoRefresh seconds={5} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#18181b] rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-zinc-50/80 dark:bg-[#141417] border-b border-zinc-200 dark:border-zinc-800 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    <th className="py-3.5 px-5">Worker</th>
                    <th className="py-3.5 px-5">Models</th>
                    <th className="py-3.5 px-5 text-right">In-Flight</th>
                    <th className="py-3.5 px-5 text-right">Running</th>
                    <th className="py-3.5 px-5 text-right">Waiting</th>
                    <th className="py-3.5 px-5 text-left">KV Cache</th>
                    <th className="py-3.5 px-5 text-right">Connected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                  {data.workers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 px-5 text-center">
                        <div className="max-w-xl mx-auto space-y-3">
                          <p className="text-sm font-bold text-zinc-950 dark:text-white">No GPU Workers Connected</p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            Launch the worker agent on your GPU host to register models and stream completions:
                          </p>
                          <div className="bg-zinc-950 dark:bg-[#111113] border border-zinc-800 text-zinc-100 rounded-lg p-3.5 text-left font-mono text-xs overflow-x-auto">
                            <code>GATEWAY_URL=&quot;ws://localhost:8080/workers/connect&quot; WORKER_TOKEN=&quot;...&quot; python worker-agent/agent.py</code>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    data.workers.map((worker) => {
                      const kvPct = percent(worker.kv_cache_usage);
                      return (
                        <tr key={worker.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-2.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                              <div>
                                <div className="font-semibold text-zinc-950 dark:text-white">{worker.name}</div>
                                <div className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">{worker.id}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="flex flex-wrap gap-1.5">
                              {worker.models.length > 0 ? (
                                worker.models.map((m) => (
                                  <span
                                    key={m}
                                    className="font-mono text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700"
                                  >
                                    {m}
                                  </span>
                                ))
                              ) : (
                                <span className="text-xs text-zinc-400">None</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold text-zinc-950 dark:text-white">
                            {worker.inflight}{" "}
                            <span className="text-zinc-400 dark:text-zinc-500 font-normal">/ {worker.max_concurrency}</span>
                          </td>
                          <td className="py-3.5 px-5 text-right font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                            {worker.running}
                          </td>
                          <td className="py-3.5 px-5 text-right font-mono tabular-nums">
                            {worker.waiting > 0 ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                {worker.waiting}
                              </span>
                            ) : (
                              <span className="text-zinc-400 dark:text-zinc-500">0</span>
                            )}
                          </td>
                          <td className="py-3.5 px-5 min-w-[160px]">
                            <div className="flex items-center gap-2.5">
                              <div className="flex-1 h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    kvPct >= 90
                                      ? "bg-rose-600"
                                      : kvPct >= 70
                                      ? "bg-amber-500"
                                      : "bg-emerald-600"
                                  }`}
                                  style={{ width: `${Math.min(100, Math.max(0, kvPct))}%` }}
                                />
                              </div>
                              <span className="font-mono tabular-nums text-xs font-semibold text-zinc-800 dark:text-zinc-200 w-10 text-right">
                                {kvPct}%
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-5 text-right text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                            {formatTime(worker.connected_at)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <div id="api-keys" className="scroll-mt-24">
          <KeyManager keys={keyRows} />
        </div>
      </main>

      <footer className="mt-auto border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] py-5">
        <div className="w-full px-6 sm:px-10 lg:px-14 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <Link href="/" className="font-semibold text-zinc-950 dark:text-zinc-100 hover:underline">
            &lt;- Back to Overview
          </Link>
          <span className="font-mono">POST /v1/chat/completions · GET /v1/models · GET /metrics</span>
        </div>
      </footer>
    </div>
  );
}
