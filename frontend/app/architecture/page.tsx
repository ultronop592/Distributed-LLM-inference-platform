import Image from "next/image";
import Link from "next/link";

import SiteHeader from "@/components/site-header";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const LIFECYCLE = [
  {
    step: "01",
    title: "API Key Auth & KeyCache",
    file: "control-plane/app/auth.py · keycache.py",
    detail: "Bearer csk_... tokens are hashed with SHA-256 and checked in a thread-safe 1024-entry TTL cache (KEY_CACHE_TTL=30s) before hitting Neon PostgreSQL.",
  },
  {
    step: "02",
    title: "Rate Limiting & Body Guard",
    file: "control-plane/app/ratelimit.py · main.py",
    detail: "SlidingWindowLimiter enforces per-key RPM (HTTP 429 + Retry-After). read_body enforces MAX_BODY_BYTES (HTTP 413) and valid JSON object structure (HTTP 400).",
  },
  {
    step: "03",
    title: "Auto Model Routing",
    file: "control-plane/app/main.py",
    detail: "When model=\"auto\", total prompt character length is compared against AUTO_THRESHOLD_CHARS (400) to select AUTO_SMALL_MODEL or AUTO_LARGE_MODEL and increment gateway_auto_route_total.",
  },
  {
    step: "04",
    title: "Worker Selection & Bounded Queue",
    file: "control-plane/app/workers.py · main.py",
    detail: "WorkerRegistry filters workers serving the model below max_concurrency and picks via least_loaded, round_robin, or random. If full, requests wait up to QUEUE_TIMEOUT=2s in MAX_QUEUE=32 before returning 503.",
  },
  {
    step: "05",
    title: "Outbound WebSocket Multiplexing",
    file: "worker-agent/agent.py",
    detail: "The GPU worker opens an outbound WebSocket to /workers/connect, forwards requests to local vLLM, and streams response_chunk frames back with zero open inbound ports.",
  },
  {
    step: "06",
    title: "Metering & Prometheus Export",
    file: "control-plane/app/metrics.py · db.py",
    detail: "metered() records TTFC and total duration histograms, increments gateway_tokens_total, and persists prompt/completion token counts to PostgreSQL.",
  },
];

export default async function ArchitecturePage() {
  const session = await getSession();
  const authed = session !== null;

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#111113] text-zinc-950 dark:text-zinc-50 flex flex-col">
      <SiteHeader active="architecture" authed={authed} userLabel={session?.name} />

      <main className="flex-1 w-full px-6 sm:px-10 lg:px-14 py-12 space-y-16">
        <section className="max-w-4xl space-y-4">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            SYSTEM ARCHITECTURE
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-zinc-950 dark:text-white leading-[1.06]">
            3D Hybrid-Cloud Topology &amp; Request Pipeline
          </h1>
          <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Every component in CloudScale AI is designed to separate latency-insensitive control-plane management from GPU-bound token generation.
          </p>
        </section>

        {/* 3D Isometric & Routing Visuals */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] overflow-hidden">
            <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#141417]">
              <Image
                src="/images/isometric-cluster.svg"
                alt="3D Isometric Hybrid Cloud Cluster with 2D Characters"
                width={720}
                height={420}
                className="w-full h-auto rounded-lg border border-zinc-200 dark:border-zinc-800"
              />
            </div>
            <div className="p-6 space-y-2">
              <h2 className="text-lg font-bold text-zinc-950 dark:text-white">3D Hybrid-Cloud Cluster</h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                The cloud gateway runs statelessly behind Render or Kubernetes while local and AWS GPU nodes initiate outbound WebSocket connections, keeping the GPU host completely isolated from inbound internet traffic.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] overflow-hidden">
            <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#141417]">
              <Image
                src="/images/routing-engine.svg"
                alt="Routing Engine Pipeline Diagram"
                width={720}
                height={340}
                className="w-full h-auto rounded-lg border border-zinc-200 dark:border-zinc-800"
              />
            </div>
            <div className="p-6 space-y-2">
              <h2 className="text-lg font-bold text-zinc-950 dark:text-white">Auth, Auto-Routing &amp; Backpressure</h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Requests pass through SHA-256 KeyCache, sliding-window RPM limiting, prompt-size model routing, and capacity-aware worker picking before streaming tokens back over SSE.
              </p>
            </div>
          </div>
        </section>

        {/* 6-Stage Request Lifecycle */}
        <section className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
              6-Stage Request Lifecycle
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
              Traced directly from <code className="font-mono">control-plane/app/</code> and <code className="font-mono">worker-agent/agent.py</code>.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {LIFECYCLE.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950">
                    STEP {item.step}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">{item.file}</span>
                </div>
                <h3 className="text-base font-bold text-zinc-950 dark:text-white">{item.title}</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href={authed ? "/playground" : "/login"}
            className="rounded-lg bg-zinc-950 dark:bg-zinc-100 px-5 py-2.5 text-sm font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white transition-colors"
          >
            {authed ? "Open Inference Playground" : "Sign in to Test Playground"}
          </Link>
          <Link
            href={authed ? "/telemetry" : "/dashboard"}
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-5 py-2.5 text-sm font-semibold text-zinc-800 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
          >
            View Live Telemetry
          </Link>
        </div>
      </main>
    </div>
  );
}
