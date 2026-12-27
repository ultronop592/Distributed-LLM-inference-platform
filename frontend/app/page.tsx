import Image from "next/image";
import Link from "next/link";

import LiveStreamPreview from "@/components/live-stream-preview";
import PerformanceCharts from "@/components/performance-charts";
import SiteHeader from "@/components/site-header";
import WorkflowDiagram from "@/components/workflow-diagram";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const WHY_CARDS = [
  {
    tag: "01 · THE PROBLEM",
    title: "Running a model locally is easy. Serving it reliably is hard.",
    body: "Raw inference engines lack user accounts, rate limiting, usage metering, and overload protection. One sudden traffic spike can exhaust GPU memory and crash active sessions.",
  },
  {
    tag: "02 · SECURE CONNECTIVITY",
    title: "Zero open firewall ports on your GPU machines.",
    body: "Private workstations and cloud GPUs often sit behind strict NAT or firewalls. Worker agents dial outbound to the cloud gateway over encrypted WebSockets—no port forwarding required.",
  },
  {
    tag: "03 · STABILITY UNDER LOAD",
    title: "Bounded queuing and graceful overload protection.",
    body: "When every connected GPU reaches its concurrency limit, excess requests wait briefly in a bounded queue before shedding cleanly with retry guidance, keeping GPU memory stable.",
  },
  {
    tag: "04 · FULL VISIBILITY",
    title: "Real-time latency, token usage, and KV-cache metrics.",
    body: "Every completion tracks Time-to-First-Chunk, total generation duration, token throughput, and live GPU cache utilization so operators always know system health.",
  },
];

const CAPABILITIES = [
  {
    badge: "WORKSTATION",
    title: "Single-Node GPU Stack",
    detail: "Run the full inference engine, gateway, dashboard, and observability suite together on a single GPU machine for local development and testing.",
  },
  {
    badge: "KUBERNETES",
    title: "Declarative Cluster Scaling",
    detail: "Deploy stateless gateway replicas with health probes, persistent model caches, and GPU runtime scheduling across managed Kubernetes clusters.",
  },
  {
    badge: "HYBRID CLOUD",
    title: "Cloud Control + Edge GPU",
    detail: "Host the lightweight control plane in the cloud while connecting private or on-premise GPU workers from anywhere over outbound tunnels.",
  },
];

export default async function HomePage() {
  const session = await getSession();
  const authed = session !== null;

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#111113] text-zinc-950 dark:text-zinc-50 flex flex-col">
      <SiteHeader active="home" authed={authed} userLabel={session?.name} />

      <main className="flex-1 w-full px-6 sm:px-10 lg:px-14 py-12 lg:py-16 space-y-24">
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-10 xl:gap-12 items-center">
          <div className="xl:col-span-7 space-y-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-3.5 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              <span>Hybrid-Cloud LLM Inference Platform</span>
            </div>

            <h1 className="text-4xl sm:text-6xl xl:text-[62px] font-bold tracking-[-0.03em] text-zinc-950 dark:text-white leading-[1.05]">
              Operate AI inference across cloud gateways and private GPUs.
            </h1>

            <p className="text-base sm:text-xl text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-3xl">
              CloudScale AI separates user authentication, rate limiting, and token streaming from heavy GPU compute. Sign in once to chat with connected models, monitor worker capacity, and manage multi-tenant access from a unified platform.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                href={authed ? "/playground" : "/login"}
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-950 dark:bg-zinc-100 px-6 py-3 text-sm font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white transition-colors"
              >
                <span>{authed ? "Open Playground" : "Sign In / Create Account"}</span>
              </Link>
              <Link
                href={authed ? "/dashboard" : "/architecture"}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] px-6 py-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                <span>{authed ? "Operations Console" : "Explore Architecture"}</span>
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-[#18181b] divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 dark:divide-zinc-800">
              <div className="p-4">
                <div className="font-mono text-lg sm:text-xl font-bold text-zinc-950 dark:text-white tabular-nums">~16 ms</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Median gateway overhead</div>
              </div>
              <div className="p-4">
                <div className="font-mono text-lg sm:text-xl font-bold text-zinc-950 dark:text-white tabular-nums">35-40/s</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Sustained request throughput</div>
              </div>
              <div className="p-4">
                <div className="font-mono text-lg sm:text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">0 ports</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Inbound required on GPU host</div>
              </div>
              <div className="p-4">
                <div className="font-mono text-lg sm:text-xl font-bold text-zinc-950 dark:text-white tabular-nums">3 strategies</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Load-aware worker routing</div>
              </div>
            </div>
          </div>

          <div className="xl:col-span-5">
            <LiveStreamPreview />
          </div>
        </section>

        <section id="workflow" className="space-y-5 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Interactive Workflow
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white mt-1">
                How Requests &amp; GPU Workers Connect
              </h2>
              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 mt-1">
                Switch between real-time token streaming, outbound worker registration, and overload backpressure.
              </p>
            </div>
          </div>
          <WorkflowDiagram />
        </section>

        <section id="graphs" className="space-y-5 scroll-mt-24">
          <PerformanceCharts />
        </section>

        <section id="architecture" className="grid grid-cols-1 lg:grid-cols-2 gap-8 scroll-mt-24">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] overflow-hidden flex flex-col">
            <div className="border-b border-zinc-200 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#141417] p-4">
              <Image
                src="/images/isometric-cluster.svg"
                alt="3D Isometric Hybrid-Cloud Outbound WebSocket Topology"
                width={720}
                height={420}
                className="w-full h-auto rounded-lg border border-zinc-200 dark:border-zinc-800"
              />
            </div>
            <div className="p-6 sm:p-8 space-y-3 flex-1">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Control Plane vs Compute Plane
              </span>
              <h3 className="text-xl font-bold text-zinc-950 dark:text-white">
                Reverse-Connect GPU Workers Behind Any Firewall
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Instead of exposing local GPU servers to the public internet, lightweight worker agents open an authenticated outbound tunnel to the cloud gateway. They advertise available models, stream generated tokens back in real time, and report live memory and queue health every few seconds.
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
                Engineered For Real Hardware
              </span>
              <h3 className="text-xl font-bold text-zinc-950 dark:text-white">
                Built &amp; Validated Under 4 GB VRAM Constraints
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Every request flows through a real inference engine with zero simulated responses. Tested up to 100 concurrent users on constrained laptop and cloud GPUs, the platform protects memory limits while keeping median response overhead around 16 milliseconds.
              </p>
            </div>
          </div>
        </section>

        <section id="why" className="space-y-6 scroll-mt-24">
          <div className="max-w-3xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Engineering Rationale
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white mt-1">
              Why CloudScale AI Exists &amp; Who It Helps
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 mt-1">
              Built for ML engineers, researchers, and teams operating self-hosted language models across hybrid infrastructure.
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

        <section id="deploy" className="space-y-6 scroll-mt-24">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Deployment Flexibility
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white mt-1">
              Run Anywhere Your GPUs Live
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {CAPABILITIES.map((item) => (
              <div key={item.badge} className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-6 space-y-2.5">
                <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">{item.badge}</span>
                <h3 className="text-lg font-bold text-zinc-950 dark:text-white">{item.title}</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] py-6">
        <div className="w-full px-6 sm:px-10 lg:px-14 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
          <span>CloudScale AI · Hybrid-Cloud LLM Inference Platform</span>
          <div className="flex items-center gap-4">
            <Link href={authed ? "/playground" : "/login"} className="text-zinc-950 dark:text-zinc-100 font-semibold hover:underline">
              {authed ? "Open Playground" : "Sign In"}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
