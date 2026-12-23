"use client";

import { useState } from "react";

type FlowMode = "stream" | "handshake" | "backpressure";

const MODES: Record<
  FlowMode,
  {
    label: string;
    summary: string;
    badge: string;
    steps: { num: string; title: string; detail: string }[];
  }
> = {
  stream: {
    label: "1. Request & Token Stream",
    summary: "Client sends an OpenAI-compatible prompt; tokens stream back over the worker's outbound WebSocket.",
    badge: "POST /v1/chat/completions",
    steps: [
      {
        num: "01",
        title: "Authenticate & Cache",
        detail: "Bearer csk_... is hashed with SHA-256 and checked in keycache before querying PostgreSQL.",
      },
      {
        num: "02",
        title: "Rate Limit & Auto Route",
        detail: "SlidingWindowLimiter enforces per-key RPM; model: \"auto\" picks small or large model by prompt chars.",
      },
      {
        num: "03",
        title: "Capacity-Aware Pick",
        detail: "WorkerRegistry selects an eligible GPU worker using least_loaded, round_robin, or random.",
      },
      {
        num: "04",
        title: "Multiplexed SSE Stream",
        detail: "worker-agent forwards to local vLLM and streams response_chunk frames back in real time.",
      },
    ],
  },
  handshake: {
    label: "2. Outbound WebSocket",
    summary: "GPU nodes behind home or VPC NAT connect outbound to the cloud gateway — zero inbound ports opened.",
    badge: "WSS /workers/connect",
    steps: [
      {
        num: "01",
        title: "Outbound Dial",
        detail: "worker-agent/agent.py opens a persistent WebSocket to the gateway with WORKER_TOKEN.",
      },
      {
        num: "02",
        title: "Model Discovery",
        detail: "Agent queries local vLLM /v1/models and sends a hello frame with models and max_concurrency.",
      },
      {
        num: "03",
        title: "Welcome & Heartbeat",
        detail: "Gateway assigns a worker_id; agent scrapes vLLM /metrics every 5s for running, waiting, and KV cache.",
      },
      {
        num: "04",
        title: "Auto Reconnect",
        detail: "If the cloud gateway sleeps or restarts, the agent reconnects with exponential backoff and jitter.",
      },
    ],
  },
  backpressure: {
    label: "3. Backpressure & Queue",
    summary: "When all GPU slots are busy, requests wait in a bounded queue instead of crashing vLLM.",
    badge: "503 + Retry-After",
    steps: [
      {
        num: "01",
        title: "Slot Saturation",
        detail: "Every worker serving the target model has reached its advertised max_concurrency.",
      },
      {
        num: "02",
        title: "Bounded Waiting Room",
        detail: "Requests enter a bounded queue (MAX_QUEUE=32) and poll for a free slot up to QUEUE_TIMEOUT=2s.",
      },
      {
        num: "03",
        title: "Clean Load Shedding",
        detail: "If the queue is full or the wait expires, the gateway returns HTTP 503 with Retry-After: 1.",
      },
      {
        num: "04",
        title: "Live Telemetry",
        detail: "gateway_queue_depth, gateway_rejections_total, and TTFC histograms export to Prometheus.",
      },
    ],
  },
};

export default function WorkflowDiagram() {
  const [mode, setMode] = useState<FlowMode>("stream");
  const current = MODES[mode];

  return (
    <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] rounded-xl overflow-hidden">
      <div className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#141417] px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Workflow modes">
          {(Object.keys(MODES) as FlowMode[]).map((key) => {
            const active = mode === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950"
                    : "bg-white dark:bg-[#18181b] text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 hover:text-zinc-950 dark:hover:text-white hover:border-zinc-300 dark:hover:border-zinc-600"
                }`}
              >
                {MODES[key].label}
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[11px] px-2.5 py-1 rounded bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 self-start sm:self-auto">
          {current.badge}
        </span>
      </div>

      <div className="p-4 sm:p-6 bg-white dark:bg-[#18181b] border-b border-zinc-200 dark:border-zinc-800">
        <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mb-5">{current.summary}</p>

        <div className="w-full overflow-x-auto rounded-lg bg-[#fafafa] border border-zinc-200 dark:border-zinc-800 p-2">
          <svg
            viewBox="0 0 920 260"
            className="w-full min-w-[680px] h-auto select-none"
            role="img"
            aria-label="CloudScale AI 2D workflow diagram"
          >
            <defs>
              <pattern id="grid-dots" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="#e4e4e7" />
              </pattern>
            </defs>
            <rect width="920" height="260" rx="8" fill="url(#grid-dots)" />

            <line
              x1="190"
              y1="125"
              x2="335"
              y2="125"
              stroke={mode === "handshake" ? "#d4d4d8" : "#09090b"}
              strokeWidth="2"
              strokeDasharray="6 6"
              className={mode === "handshake" ? "" : "animate-dash-flow"}
            />
            <polygon
              points="335,125 327,120 327,130"
              fill={mode === "handshake" ? "#d4d4d8" : "#09090b"}
            />
            <rect x="218" y="98" width="90" height="20" rx="4" fill="#ffffff" stroke="#e4e4e7" />
            <text x="263" y="112" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#3f3f46">
              {mode === "backpressure" ? "Queue / 503" : "HTTPS SSE"}
            </text>

            <line
              x1="525"
              y1="125"
              x2="680"
              y2="125"
              stroke={mode === "backpressure" ? "#d97706" : "#059669"}
              strokeWidth="2"
              strokeDasharray="6 6"
              className={mode === "handshake" ? "animate-dash-flow-reverse" : "animate-dash-flow"}
            />
            {mode === "handshake" ? (
              <polygon points="525,125 533,120 533,130" fill="#059669" />
            ) : (
              <polygon
                points="680,125 672,120 672,130"
                fill={mode === "backpressure" ? "#d97706" : "#059669"}
              />
            )}
            <rect x="546" y="98" width="114" height="20" rx="4" fill="#ffffff" stroke="#e4e4e7" />
            <text x="603" y="112" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#3f3f46">
              {mode === "handshake" ? "<- Outbound WSS" : "WSS Multiplex"}
            </text>

            <g transform="translate(28, 42)">
              <rect width="162" height="168" rx="10" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
              <g className="animate-character-idle">
                <circle cx="81" cy="52" r="15" fill="#fafafa" stroke="#09090b" strokeWidth="2" />
                <path d="M66 49 C68 37, 94 37, 96 49" fill="#09090b" />
                <circle cx="76" cy="53" r="1.6" fill="#09090b" />
                <circle cx="86" cy="53" r="1.6" fill="#09090b" />
                <path d="M55 96 C55 77, 107 77, 107 96" fill="#f4f4f5" stroke="#09090b" strokeWidth="2" />
                <rect x="58" y="88" width="46" height="26" rx="3" fill="#09090b" />
                <rect x="62" y="92" width="38" height="18" rx="1.5" fill="#ffffff" />
                <line x1="67" y1="98" x2="88" y2="98" stroke="#059669" strokeWidth="2" />
                <line x1="67" y1="104" x2="94" y2="104" stroke="#a1a1aa" strokeWidth="2" />
              </g>
              <text x="81" y="136" textAnchor="middle" fontSize="12" fontWeight="600" fill="#09090b">
                Client App / SDK
              </text>
              <text x="81" y="153" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#71717a">
                OpenAI-compatible
              </text>
            </g>

            <g transform="translate(335, 34)">
              <rect
                width="190"
                height="184"
                rx="10"
                fill="#ffffff"
                stroke="#09090b"
                strokeWidth="2"
              />
              <rect x="12" y="12" width="166" height="24" rx="5" fill="#09090b" />
              <text x="95" y="28" textAnchor="middle" fontSize="11" fontWeight="600" fill="#ffffff">
                CloudScale Gateway
              </text>

              <rect x="14" y="48" width="162" height="26" rx="5" fill="#fafafa" stroke="#e4e4e7" />
              <text x="24" y="65" fontSize="10" fontFamily="monospace" fill="#09090b">
                Auth + KeyCache (TTL)
              </text>

              <rect x="14" y="82" width="162" height="26" rx="5" fill="#fafafa" stroke="#e4e4e7" />
              <text x="24" y="99" fontSize="10" fontFamily="monospace" fill="#09090b">
                RateLimit + AutoRouter
              </text>

              <rect
                x="14"
                y="116"
                width="162"
                height="26"
                rx="5"
                fill={mode === "backpressure" ? "#fef3c7" : "#ecfdf5"}
                stroke={mode === "backpressure" ? "#f59e0b" : "#10b981"}
              />
              <text
                x="24"
                y="133"
                fontSize="10"
                fontFamily="monospace"
                fill={mode === "backpressure" ? "#92400e" : "#065f46"}
              >
                {mode === "backpressure" ? "Queue (MAX_QUEUE=32)" : "Picker (least_loaded)"}
              </text>

              <text x="95" y="166" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#71717a">
                FastAPI · Neon Postgres
              </text>
            </g>

            <g transform="translate(680, 34)">
              <rect width="212" height="184" rx="10" fill="#ffffff" stroke="#e4e4e7" strokeWidth="1.5" />
              <g className="animate-character-idle">
                <circle cx="58" cy="64" r="14" fill="#fafafa" stroke="#09090b" strokeWidth="2" />
                <path d="M44 61 C46 49, 70 49, 72 61" fill="#09090b" />
                <circle cx="53" cy="65" r="1.5" fill="#09090b" />
                <circle cx="63" cy="65" r="1.5" fill="#09090b" />
                <path d="M36 106 C36 88, 80 88, 80 106" fill="#f4f4f5" stroke="#09090b" strokeWidth="2" />
                <path d="M43 63 L43 72 L52 74" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" />

                <rect x="96" y="46" width="98" height="66" rx="6" fill="#09090b" />
                <text x="145" y="65" textAnchor="middle" fontSize="10" fontWeight="600" fontFamily="monospace" fill="#ffffff">
                  vLLM + GPU
                </text>
                <rect x="106" y="75" width="78" height="8" rx="2" fill="#27272a" />
                <rect x="106" y="75" width="52" height="8" rx="2" fill="#10b981" />
                <rect x="106" y="90" width="78" height="8" rx="2" fill="#27272a" />
                <rect x="106" y="90" width="38" height="8" rx="2" fill="#34d399" />
              </g>
              <text x="106" y="142" textAnchor="middle" fontSize="12" fontWeight="600" fill="#09090b">
                Worker Agent + vLLM
              </text>
              <text x="106" y="159" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#71717a">
                No open inbound ports
              </text>
            </g>
          </svg>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 dark:divide-zinc-800 bg-zinc-50/40 dark:bg-[#141417]">
        {current.steps.map((step) => (
          <div key={step.num} className="p-4 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-semibold text-zinc-400 dark:text-zinc-500">{step.num}</span>
              <h4 className="text-xs font-semibold text-zinc-950 dark:text-white">{step.title}</h4>
            </div>
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{step.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
