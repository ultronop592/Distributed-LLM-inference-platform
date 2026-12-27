"use client";

import { useState } from "react";

type ChartTab = "latency" | "throughput" | "backpressure";

const LATENCY_POINTS = [
  { users: "1 user", directMs: 19, gatewayMs: 35, p95Ms: 48 },
  { users: "10 users", directMs: 24, gatewayMs: 41, p95Ms: 62 },
  { users: "25 users", directMs: 34, gatewayMs: 52, p95Ms: 84 },
  { users: "50 users", directMs: 51, gatewayMs: 69, p95Ms: 118 },
];

const THROUGHPUT_POINTS = [
  { label: "1u", rps: 6.2 },
  { label: "10u", rps: 18.4 },
  { label: "25u", rps: 29.8 },
  { label: "40u", rps: 36.5 },
  { label: "50u", rps: 38.9 },
];

const BACKPRESSURE_POINTS = [
  { load: "Normal (6 req)", ok: 6, shed: 0 },
  { load: "Peak (16 req)", ok: 16, shed: 0 },
  { load: "Burst (36 req)", ok: 32, shed: 4 },
  { load: "Flood (52 req)", ok: 32, shed: 20 },
];

export default function PerformanceCharts() {
  const [tab, setTab] = useState<ChartTab>("latency");
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] overflow-hidden">
      <div className="border-b border-zinc-200 dark:border-zinc-800 px-5 sm:px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-zinc-50/70 dark:bg-[#141417]">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            2D TELEMETRY &amp; SCALING GRAPHS
          </span>
          <h3 className="text-base sm:text-lg font-bold text-zinc-950 dark:text-white mt-0.5">
            Measured Gateway Latency, Throughput &amp; Load Shedding
          </h3>
        </div>

        <div
          className="inline-flex p-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113]"
          role="tablist"
          aria-label="Performance chart views"
        >
          {(
            [
              { id: "latency", label: "Latency (TTFC)" },
              { id: "throughput", label: "Throughput" },
              { id: "backpressure", label: "Backpressure" },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(item.id);
                  setSelectedIdx(0);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-8">
          {tab === "latency" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-600 dark:text-zinc-400">
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-sm bg-zinc-300 dark:bg-zinc-600" />
                  Direct Engine p50 (ms)
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-sm bg-zinc-950 dark:bg-zinc-100" />
                  CloudScale Gateway p50 (ms)
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-sm bg-emerald-600 dark:bg-emerald-500" />
                  Gateway p95 (ms)
                </span>
              </div>

              <svg
                viewBox="0 0 640 240"
                className="w-full h-auto overflow-visible"
                role="img"
                aria-label="2D bar chart of Time to First Chunk latency across concurrency"
              >
                {[0, 30, 60, 90, 120].map((tick) => {
                  const y = 200 - (tick / 130) * 170;
                  return (
                    <g key={tick}>
                      <line
                        x1="44"
                        y1={y}
                        x2="620"
                        y2={y}
                        className="stroke-zinc-200 dark:stroke-zinc-800"
                        strokeDasharray={tick === 0 ? undefined : "3 3"}
                      />
                      <text
                        x="36"
                        y={y + 4}
                        textAnchor="end"
                        className="fill-zinc-400 dark:fill-zinc-500 font-mono text-[10px]"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}

                {LATENCY_POINTS.map((pt, idx) => {
                  const groupX = 76 + idx * 140;
                  const hDirect = (pt.directMs / 130) * 170;
                  const hGw = (pt.gatewayMs / 130) * 170;
                  const hP95 = (pt.p95Ms / 130) * 170;
                  const active = selectedIdx === idx;
                  return (
                    <g
                      key={pt.users}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => setSelectedIdx(idx)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={groupX - 10}
                        y={16}
                        width={106}
                        height={194}
                        rx={8}
                        className={
                          active
                            ? "fill-zinc-100/80 dark:fill-zinc-800/50"
                            : "fill-transparent"
                        }
                      />
                      <rect
                        x={groupX}
                        y={200 - hDirect}
                        width={24}
                        height={hDirect}
                        rx={3}
                        className="fill-zinc-300 dark:fill-zinc-600"
                      />
                      <rect
                        x={groupX + 30}
                        y={200 - hGw}
                        width={24}
                        height={hGw}
                        rx={3}
                        className="fill-zinc-950 dark:fill-zinc-100"
                      />
                      <rect
                        x={groupX + 60}
                        y={200 - hP95}
                        width={24}
                        height={hP95}
                        rx={3}
                        className="fill-emerald-600 dark:fill-emerald-500"
                      />
                      <text
                        x={groupX + 42}
                        y={222}
                        textAnchor="middle"
                        className="fill-zinc-600 dark:fill-zinc-400 font-mono text-[11px]"
                      >
                        {pt.users}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}

          {tab === "throughput" && (
            <div className="space-y-4">
              <div className="flex items-center gap-5 text-xs text-zinc-600 dark:text-zinc-400">
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-0.5 bg-emerald-600 dark:bg-emerald-500" />
                  Sustained Requests / Second (RTX 2050 4GB)
                </span>
              </div>

              <svg
                viewBox="0 0 640 240"
                className="w-full h-auto overflow-visible"
                role="img"
                aria-label="2D line chart of throughput scaling across user concurrency"
              >
                {[0, 10, 20, 30, 40].map((tick) => {
                  const y = 200 - (tick / 45) * 170;
                  return (
                    <g key={tick}>
                      <line
                        x1="44"
                        y1={y}
                        x2="620"
                        y2={y}
                        className="stroke-zinc-200 dark:stroke-zinc-800"
                        strokeDasharray={tick === 0 ? undefined : "3 3"}
                      />
                      <text
                        x="36"
                        y={y + 4}
                        textAnchor="end"
                        className="fill-zinc-400 dark:fill-zinc-500 font-mono text-[10px]"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}

                <polygon
                  points={`80,200 ${THROUGHPUT_POINTS.map((p, i) => `${80 + i * 125},${200 - (p.rps / 45) * 170}`).join(" ")} 580,200`}
                  className="fill-emerald-500/10 dark:fill-emerald-500/15"
                />
                <polyline
                  fill="none"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  className="stroke-emerald-600 dark:stroke-emerald-400"
                  points={THROUGHPUT_POINTS.map(
                    (p, i) => `${80 + i * 125},${200 - (p.rps / 45) * 170}`,
                  ).join(" ")}
                />

                {THROUGHPUT_POINTS.map((pt, idx) => {
                  const cx = 80 + idx * 125;
                  const cy = 200 - (pt.rps / 45) * 170;
                  const active = selectedIdx === idx;
                  return (
                    <g
                      key={pt.label}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => setSelectedIdx(idx)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={cx}
                        cy={cy}
                        r={active ? 7 : 5}
                        className="fill-white dark:fill-[#18181b] stroke-emerald-600 dark:stroke-emerald-400"
                        strokeWidth="2.5"
                      />
                      <text
                        x={cx}
                        y={cy - 12}
                        textAnchor="middle"
                        className="fill-zinc-900 dark:fill-zinc-100 font-mono text-[11px] font-semibold"
                      >
                        {pt.rps}/s
                      </text>
                      <text
                        x={cx}
                        y={222}
                        textAnchor="middle"
                        className="fill-zinc-600 dark:fill-zinc-400 font-mono text-[11px]"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}

          {tab === "backpressure" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-600 dark:text-zinc-400">
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-sm bg-emerald-600 dark:bg-emerald-500" />
                  Completed (200 OK)
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-sm bg-amber-500" />
                  Cleanly Shed (503 Retry-After)
                </span>
              </div>

              <svg
                viewBox="0 0 640 240"
                className="w-full h-auto overflow-visible"
                role="img"
                aria-label="2D stacked bar chart showing bounded queue capacity and 503 load shedding"
              >
                {[0, 15, 30, 45, 60].map((tick) => {
                  const y = 200 - (tick / 60) * 170;
                  return (
                    <g key={tick}>
                      <line
                        x1="44"
                        y1={y}
                        x2="620"
                        y2={y}
                        className="stroke-zinc-200 dark:stroke-zinc-800"
                        strokeDasharray={tick === 0 ? undefined : "3 3"}
                      />
                      <text
                        x="36"
                        y={y + 4}
                        textAnchor="end"
                        className="fill-zinc-400 dark:fill-zinc-500 font-mono text-[10px]"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}

                {BACKPRESSURE_POINTS.map((pt, idx) => {
                  const x = 90 + idx * 135;
                  const hOk = (pt.ok / 60) * 170;
                  const hShed = (pt.shed / 60) * 170;
                  return (
                    <g
                      key={pt.load}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => setSelectedIdx(idx)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={x}
                        y={200 - hOk}
                        width={56}
                        height={hOk}
                        rx={3}
                        className="fill-emerald-600 dark:fill-emerald-500"
                      />
                      {pt.shed > 0 && (
                        <rect
                          x={x}
                          y={200 - hOk - hShed}
                          width={56}
                          height={hShed}
                          rx={3}
                          className="fill-amber-500"
                        />
                      )}
                      <text
                        x={x + 28}
                        y={222}
                        textAnchor="middle"
                        className="fill-zinc-600 dark:fill-zinc-400 font-mono text-[10px]"
                      >
                        {pt.load}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111113] p-5 space-y-4">
          <div className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Selected Point Summary
          </div>
          {tab === "latency" && (
            <div className="space-y-3">
              <div className="text-lg font-bold text-zinc-950 dark:text-white">
                {LATENCY_POINTS[selectedIdx]?.users}
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">Direct Engine p50</span>
                  <span className="font-mono font-semibold">{LATENCY_POINTS[selectedIdx]?.directMs} ms</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">Gateway p50</span>
                  <span className="font-mono font-semibold">{LATENCY_POINTS[selectedIdx]?.gatewayMs} ms</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">Gateway p95</span>
                  <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                    {LATENCY_POINTS[selectedIdx]?.p95Ms} ms
                  </span>
                </div>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed pt-2 border-t border-zinc-200 dark:border-zinc-800">
                The control plane adds ~16 ms median overhead for authentication, rate limiting, and WebSocket framing.
              </p>
            </div>
          )}

          {tab === "throughput" && (
            <div className="space-y-3">
              <div className="text-lg font-bold text-zinc-950 dark:text-white">
                {THROUGHPUT_POINTS[selectedIdx]?.label} Concurrency
              </div>
              <div className="font-mono text-3xl font-bold text-emerald-700 dark:text-emerald-400">
                {THROUGHPUT_POINTS[selectedIdx]?.rps} req/s
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed pt-2 border-t border-zinc-200 dark:border-zinc-800">
                Continuous batching in vLLM saturates GPU compute cleanly while the gateway multiplexes concurrent streams.
              </p>
            </div>
          )}

          {tab === "backpressure" && (
            <div className="space-y-3">
              <div className="text-lg font-bold text-zinc-950 dark:text-white">
                {BACKPRESSURE_POINTS[selectedIdx]?.load}
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">Served Requests</span>
                  <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                    {BACKPRESSURE_POINTS[selectedIdx]?.ok}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">Shed (503 Retry-After)</span>
                  <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                    {BACKPRESSURE_POINTS[selectedIdx]?.shed}
                  </span>
                </div>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed pt-2 border-t border-zinc-200 dark:border-zinc-800">
                A bounded waiting room prevents sudden traffic spikes from exhausting GPU KV-cache memory.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
