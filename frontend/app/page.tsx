import Image from "next/image";
import Link from "next/link";

import LiveStreamPreview from "@/components/live-stream-preview";
import ThemeToggle from "@/components/theme-toggle";
import WorkflowDiagram from "@/components/workflow-diagram";
import { isAuthenticated } from "@/lib/session";

export const dynamic = "force-dynamic";

const WHY_CARDS = [
  {
    tag: "01 · PROBLEM",
    title: "Running vLLM is easy. Operating it as a service is not.",
    body: "A raw inference engine has no API key authentication, no per-tenant rate limiting, no token accounting, and no protection against sudden request bursts exhausting GPU KV-cache memory.",
  },
  {
    tag: "02 · NETWORKING",
    title: "Zero inbound firewall ports on GPU hosts.",
    body: "Home labs and private VPC GPUs sit behind NAT. CloudScale's worker agent dials outbound over WebSockets (/workers/connect), multiplexing token streams back to the cloud without port forwarding.",
  },
  {
    tag: "03 · BACKPRESSURE",
    title: "Bounded waiting room and clean 503 load shedding.",
    body: "When every worker hits max_concurrency, requests wait up to QUEUE_TIMEOUT (2s) inside a bounded queue (MAX_QUEUE=32) before shedding cleanly with HTTP 503 and Retry-After: 1.",
  },
  {
    tag: "04 · OBSERVABILITY",
    title: "Reproducible telemetry, not guesswork.",
    body: "Every completion records Time-to-First-Chunk (TTFC), total duration, KV-cache utilization, and token counts to Prometheus and Grafana, validated with Locust load matrices up to 100 users.",
  },
];

const DEPLOYMENT_MODES = [
  {
    mode: "MODE A · LOCAL",
    title: "Docker Compose Stack",
    detail: "Runs vLLM, FastAPI Gateway, Worker Agent, Next.js Dashboard, Prometheus, and Grafana together on a single GPU workstation.",
    cmd: "docker compose -f infrastructure/docker/compose.yaml up -d",
  },
  {
    mode: "MODE B · KUBERNETES",
    title: "k3s + Helm Chart",
    detail: "Deploys split /livez and /healthz probes, Alembic pre-upgrade migration hooks, PVC model weight caching, and GPU RuntimeClass scheduling.",
    cmd: "helm install cloudscale infrastructure/helm/cloudscale -n cloudscale",
  },
  {
    mode: "MODE C · HYBRID CLOUD",
    title: "Render Gateway + AWS GPU",
    detail: "Hosts the control plane on Render's free tier backed by Neon PostgreSQL while AWS g4dn.xlarge small/large workers connect outbound over WSS.",
    cmd: "docker compose -f infrastructure/docker/compose.worker.yaml --profile small --profile large up -d",
  },
];

const ENDPOINTS = [
  { method: "POST", path: "/v1/chat/completions", auth: "API Key (csk_...)", desc: "OpenAI-compatible chat completions with SSE streaming, auto-routing, and usage metering" },
  { method: "GET", path: "/v1/models", auth: "API Key (csk_...)", desc: "Sorted union of models served by connected workers plus auto when configured" },
  { method: "WS", path: "/workers/connect", auth: "WORKER_TOKEN", desc: "Outbound worker registration, 5s KV-cache heartbeats, and multiplexed streaming" },
  { method: "GET", path: "/metrics", auth: "METRICS_TOKEN", desc: "Prometheus metrics (TTFC, duration, queue depth, rejections, worker gauges)" },
  { method: "GET", path: "/livez · /healthz", auth: "Public", desc: "Split liveness (/livez) and worker-aware readiness (/healthz) probes" },
];

export default async function HomePage() {
  const authed = await isAuthenticated();

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#111113] text-zinc-950 dark:text-zinc-50 flex flex-col">
      {/* Full-Width Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#18181b]/95 backdrop-blur-sm border-b border-zinc-200 dark:border-zinc-800">
        <div className="w-full px-6 sm:px-10 lg:px-14 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-md bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h10a4 4 0 004-4 4 4 0 00-4-4 7 7 0 00-13 1 4 4 0 00-1 3z" />
              </svg>
            </span>
            <div className="flex items-center gap-2">
              <span className="font-bold text-base tracking-tight text-zinc-950 dark:text-zinc-50">CloudScale AI</span>
              <span className="hidden sm:inline-block font-mono text-[11px] px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                v0.1.0
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-8 text-sm font-medium text-zinc-600 dark:text-zinc-400">
            <a href="#workflow" className="hover:text-zinc-950 dark:hover:text-white transition-colors">Workflow</a>
            <a href="#architecture" className="hover:text-zinc-950 dark:hover:text-white transition-colors">Architecture</a>
            <a href="#why" className="hover:text-zinc-950 dark:hover:text-white transition-colors">Why CloudScale</a>
            <a href="#deploy" className="hover:text-zinc-950 dark:hover:text-white transition-colors">Deployments</a>
            <a href="#api" className="hover:text-zinc-950 dark:hover:text-white transition-colors">API Surface</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {authed ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 dark:bg-zinc-100 px-4 py-2 text-xs font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white transition-colors"
              >
                <span>Open Console</span>
                <span aria-hidden="true">-&gt;</span>
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-3.5 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center rounded-lg bg-zinc-950 dark:bg-zinc-100 px-4 py-2 text-xs font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white transition-colors"
                >
                  Console
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full px-6 sm:px-10 lg:px-14 py-12 lg:py-16 space-y-24">
        {/* Full-Width 2-Column Split Hero */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-10 xl:gap-12 items-center">
          <div className="xl:col-span-7 space-y-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-3.5 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              <span>Hybrid-Cloud LLM Inference Platform · Real vLLM Serving</span>
            </div>

            <h1 className="text-4xl sm:text-6xl xl:text-[64px] font-bold tracking-[-0.03em] text-zinc-950 dark:text-white leading-[1.04]">
              Operate vLLM inference across cloud gateways and local GPUs.
            </h1>

            <p className="text-base sm:text-xl text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-3xl">
              CloudScale AI separates the control plane from GPU compute. A FastAPI gateway handles SHA-256 API keys, rate limits, bounded queuing, and SSE streaming in the cloud, while outbound WebSocket worker agents connect your GPU nodes safely from behind any firewall.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                href={authed ? "/dashboard" : "/login"}
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-950 dark:bg-zinc-100 px-6 py-3 text-sm font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white transition-colors"
              >
                <span>{authed ? "Open Operations Console" : "Sign in to Console"}</span>
              </Link>
              <a
                href="#workflow"
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] px-6 py-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                <span>Inspect 2D Workflow</span>
              </a>
            </div>

            {/* Key Project Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-[#18181b] divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 dark:divide-zinc-800">
              <div className="p-4">
                <div className="font-mono text-lg sm:text-xl font-bold text-zinc-950 dark:text-white tabular-nums">~16 ms</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Median gateway TTFC overhead</div>
              </div>
              <div className="p-4">
                <div className="font-mono text-lg sm:text-xl font-bold text-zinc-950 dark:text-white tabular-nums">35-40/s</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Sustained RTX 2050 throughput</div>
              </div>
              <div className="p-4">
                <div className="font-mono text-lg sm:text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">0 ports</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Inbound required on GPU host</div>
              </div>
              <div className="p-4">
                <div className="font-mono text-lg sm:text-xl font-bold text-zinc-950 dark:text-white tabular-nums">3 modes</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">least_loaded · round_robin · random</div>
              </div>
            </div>
          </div>

          <div className="xl:col-span-5">
            <LiveStreamPreview />
          </div>
        </section>

        {/* Full-Width Interactive 2D Character Workflow */}
        <section id="workflow" className="space-y-5 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Interactive Architecture
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white mt-1">
                How Requests &amp; Workers Flow
              </h2>
              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 mt-1">
                Switch between live SSE token streaming, outbound WebSocket registration, and overload backpressure.
              </p>
            </div>
          </div>
          <WorkflowDiagram />
        </section>

        {/* Visual Topology & Hardware Engineering Deep-Dive */}
        <section id="architecture" className="grid grid-cols-1 lg:grid-cols-2 gap-8 scroll-mt-24">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] overflow-hidden flex flex-col">
            <div className="border-b border-zinc-200 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#141417] p-4">
              <Image
                src="/images/hybrid-topology.svg"
                alt="Hybrid-cloud outbound WebSocket topology diagram"
                width={640}
                height={380}
                className="w-full h-auto rounded-lg border border-zinc-200 dark:border-zinc-800"
              />
            </div>
            <div className="p-6 sm:p-8 space-y-3 flex-1">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Control Plane vs Data Plane
              </span>
              <h3 className="text-xl font-bold text-zinc-950 dark:text-white">
                Reverse-Connect GPU Workers Behind Any NAT
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Instead of exposing vLLM port 8000 to the public internet, <code className="font-mono text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-200 px-1.5 py-0.5 rounded">worker-agent/agent.py</code> initiates an authenticated outbound WebSocket connection to the cloud gateway. It discovers local models, streams token chunks back over multiplexed JSON frames, and reports <code className="font-mono text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-200 px-1.5 py-0.5 rounded">running</code>, <code className="font-mono text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-200 px-1.5 py-0.5 rounded">waiting</code>, and KV-cache usage every 5 seconds.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] overflow-hidden flex flex-col">
            <div className="border-b border-zinc-200 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#141417] p-4">
              <Image
                src="/images/gpu-hardware.svg"
                alt="NVIDIA RTX 2050 4GB benchmark and hardware constraints"
                width={640}
                height={380}
                className="w-full h-auto rounded-lg border border-zinc-200 dark:border-zinc-800"
              />
            </div>
            <div className="p-6 sm:p-8 space-y-3 flex-1">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Measured On Constrained Hardware
              </span>
              <h3 className="text-xl font-bold text-zinc-950 dark:text-white">
                Engineered Around Real 4 GB VRAM Limits
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                CloudScale AI uses real vLLM inference with zero mocked responses. Benchmarked with Locust up to 100 concurrent users on an RTX 2050 (4 GB VRAM, Qwen2.5-0.5B-Instruct), the gateway adds only ~16 ms median overhead to Time-to-First-Chunk and sustains 35-40 req/s at 99-100% GPU utilization with zero dropped requests.
              </p>
            </div>
          </div>
        </section>

        {/* Why CloudScale AI Was Built */}
        <section id="why" className="space-y-6 scroll-mt-24">
          <div className="max-w-3xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Engineering Rationale
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white mt-1">
              Why It Is Built &amp; Why It Matters
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 mt-1">
              Designed for ML systems engineers, students, and teams operating self-hosted models across consumer and cloud GPUs.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-[#18181b] divide-y md:divide-y-0 overflow-hidden">
            {WHY_CARDS.map((card, idx) => (
              <div
                key={card.tag}
                className={`p-7 space-y-2.5 ${
                  idx % 2 === 0 ? "md:border-r md:border-zinc-200 dark:md:border-zinc-800" : ""
                } ${idx < 2 ? "md:border-b md:border-zinc-200 dark:md:border-zinc-800" : ""}`}
              >
                <span className="font-mono text-xs font-semibold tracking-wider text-zinc-400 dark:text-zinc-500">
                  {card.tag}
                </span>
                <h3 className="text-lg font-bold text-zinc-950 dark:text-white">{card.title}</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{card.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Deployment Modes */}
        <section id="deploy" className="space-y-6 scroll-mt-24">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Portability
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white mt-1">
              Three Deployment Topologies
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {DEPLOYMENT_MODES.map((item) => (
              <div key={item.mode} className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">{item.mode}</span>
                  <h3 className="text-lg font-bold text-zinc-950 dark:text-white">{item.title}</h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{item.detail}</p>
                </div>
                <div className="rounded-lg bg-zinc-950 dark:bg-[#111113] border border-zinc-800 p-3 font-mono text-[11px] text-zinc-200 overflow-x-auto">
                  <code>{item.cmd}</code>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* API Surface Table */}
        <section id="api" className="space-y-5 scroll-mt-24">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Endpoints
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white mt-1">
              Gateway API Surface
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 mt-1">
              Drop-in OpenAI-compatible inference endpoints alongside operational probes and worker multiplexing.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-[#141417] text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    <th className="py-3.5 px-5">Method</th>
                    <th className="py-3.5 px-5">Endpoint</th>
                    <th className="py-3.5 px-5">Auth</th>
                    <th className="py-3.5 px-5">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                  {ENDPOINTS.map((ep) => (
                    <tr key={ep.path} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                      <td className="py-3.5 px-5 font-mono text-xs font-bold text-zinc-950 dark:text-white">{ep.method}</td>
                      <td className="py-3.5 px-5 font-mono text-xs text-zinc-900 dark:text-zinc-200">{ep.path}</td>
                      <td className="py-3.5 px-5 font-mono text-xs text-zinc-500 dark:text-zinc-400">{ep.auth}</td>
                      <td className="py-3.5 px-5 text-sm text-zinc-600 dark:text-zinc-400">{ep.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] py-6">
        <div className="w-full px-6 sm:px-10 lg:px-14 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
          <span>CloudScale AI · Hybrid-Cloud LLM Inference Platform</span>
          <div className="flex items-center gap-4">
            <Link href={authed ? "/dashboard" : "/login"} className="text-zinc-950 dark:text-zinc-100 font-semibold hover:underline">
              {authed ? "Operations Console" : "Admin Sign In"}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
