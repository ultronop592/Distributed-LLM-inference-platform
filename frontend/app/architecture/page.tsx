import Image from "next/image";
import Link from "next/link";

import SiteHeader from "@/components/site-header";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const LIFECYCLE = [
  {
    step: "01",
    title: "Authentication & Key Caching",
    stage: "Identity Layer",
    detail: "Incoming requests are authenticated via hashed API keys checked against an in-memory TTL cache before querying PostgreSQL.",
  },
  {
    step: "02",
    title: "Rate Limiting & Payload Guard",
    stage: "Edge Protection",
    detail: "A per-key sliding window enforces fair request quotas while payload validation rejects malformed or oversized inputs immediately.",
  },
  {
    step: "03",
    title: "Prompt-Aware Model Routing",
    stage: "Smart Dispatch",
    detail: "Automatic routing inspects prompt length to dispatch short queries to fast compact models and longer prompts to higher-capacity models.",
  },
  {
    step: "04",
    title: "Capacity Selection & Bounded Queue",
    stage: "Backpressure",
    detail: "The scheduler selects an eligible worker by load or round-robin. When saturated, requests wait in a bounded queue before shedding cleanly.",
  },
  {
    step: "05",
    title: "Outbound WebSocket Tunnel",
    stage: "Compute Bridge",
    detail: "GPU workers initiate outbound encrypted connections to the cloud gateway and stream tokens back with zero open inbound ports.",
  },
  {
    step: "06",
    title: "Token Metering & Telemetry",
    stage: "Observability",
    detail: "Every response records Time-to-First-Chunk, total duration, and prompt/completion token counts for billing and live dashboards.",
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
            Hybrid-Cloud Topology &amp; Request Pipeline
          </h1>
          <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Every layer in CloudScale AI is designed to separate lightweight control-plane orchestration from GPU-bound token generation.
          </p>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] overflow-hidden">
            <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#141417]">
              <Image
                src="/images/isometric-cluster.svg"
                alt="3D Isometric Hybrid Cloud Cluster"
                width={720}
                height={420}
                className="w-full h-auto rounded-lg border border-zinc-200 dark:border-zinc-800"
              />
            </div>
            <div className="p-6 space-y-2">
              <h2 className="text-lg font-bold text-zinc-950 dark:text-white">3D Hybrid-Cloud Cluster</h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                The cloud gateway runs statelessly while local and cloud GPU nodes initiate outbound WebSocket connections, keeping GPU hosts isolated from inbound internet traffic.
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
                Requests pass through key caching, sliding-window rate limiting, prompt-size model routing, and capacity-aware worker picking before streaming tokens back in real time.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
              6-Stage Request Lifecycle
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
              How every prompt travels from client sign-in to GPU token streaming and usage accounting.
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
                  <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">{item.stage}</span>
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
