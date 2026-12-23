"use client";

import { useEffect, useState } from "react";

type ScenarioKey = "auto_small" | "auto_large" | "backpressure";

const SCENARIOS: Record<
  ScenarioKey,
  {
    label: string;
    prompt: string;
    targetModel: string;
    worker: string;
    status: string;
    ttfcMs: number;
    kvCache: number;
    tokens: string[];
  }
> = {
  auto_small: {
    label: "Short Prompt (auto -> 0.5B)",
    prompt: "Explain KV cache in one sentence.",
    targetModel: "Qwen/Qwen2.5-0.5B-Instruct",
    worker: "aws-small · least_loaded",
    status: "200 OK · SSE",
    ttfcMs: 37,
    kvCache: 24,
    tokens: [
      "KV ",
      "cache ",
      "stores ",
      "key ",
      "and ",
      "value ",
      "tensors ",
      "from ",
      "previous ",
      "tokens ",
      "so ",
      "the ",
      "model ",
      "avoids ",
      "recomputing ",
      "attention ",
      "at ",
      "every ",
      "decoding ",
      "step.",
    ],
  },
  auto_large: {
    label: "Long Prompt (auto -> 1.5B AWQ)",
    prompt: "Summarize this 600-char architecture spec...",
    targetModel: "Qwen/Qwen2.5-1.5B-Instruct-AWQ",
    worker: "aws-large · least_loaded",
    status: "200 OK · SSE",
    ttfcMs: 61,
    kvCache: 58,
    tokens: [
      "Prompts ",
      "above ",
      "AUTO_THRESHOLD_CHARS ",
      "(400) ",
      "automatically ",
      "route ",
      "to ",
      "the ",
      "1.5B ",
      "AWQ ",
      "worker ",
      "while ",
      "keeping ",
      "short ",
      "chat ",
      "requests ",
      "on ",
      "the ",
      "0.5B ",
      "tier.",
    ],
  },
  backpressure: {
    label: "Saturated Queue (503 Shed)",
    prompt: "Concurrent burst > max_concurrency",
    targetModel: "Qwen/Qwen2.5-0.5B-Instruct",
    worker: "queue_wait=2.0s · MAX_QUEUE=32",
    status: "503 · Retry-After: 1",
    ttfcMs: 2000,
    kvCache: 94,
    tokens: [
      '{"error": ',
      '{"message": ',
      '"All workers are busy, ',
      'retry shortly", ',
      '"type": ',
      '"overloaded_error"}}',
    ],
  },
};

export default function LiveStreamPreview() {
  const [scenario, setScenario] = useState<ScenarioKey>("auto_small");
  const [visibleCount, setVisibleCount] = useState(0);
  const current = SCENARIOS[scenario];

  useEffect(() => {
    const timer = setInterval(() => {
      setVisibleCount((prev) => {
        if (prev >= current.tokens.length + 8) {
          return 0;
        }
        return prev + 1;
      });
    }, 110);
    return () => clearInterval(timer);
  }, [current.tokens.length]);

  const streamedText = current.tokens.slice(0, visibleCount).join("");
  const isError = scenario === "backpressure";

  return (
    <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-[#18181b] overflow-hidden flex flex-col">
      <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#141417] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
          <span className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            LIVE INFERENCE TRACE
          </span>
        </div>
        <span
          className={`font-mono text-[11px] px-2 py-0.5 rounded border ${
            isError
              ? "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
              : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
          }`}
        >
          {current.status}
        </span>
      </div>

      <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap gap-1.5 bg-white dark:bg-[#18181b]">
        {(Object.keys(SCENARIOS) as ScenarioKey[]).map((key) => {
          const active = scenario === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setScenario(key);
                setVisibleCount(0);
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950"
                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
              }`}
            >
              {SCENARIOS[key].label}
            </button>
          );
        })}
      </div>

      <div className="p-4 space-y-3 flex-1">
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111113] p-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
            <span>POST /v1/chat/completions</span>
            <span>model=&quot;auto&quot;</span>
          </div>
          <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">&quot;{current.prompt}&quot;</p>
        </div>

        <div className="rounded-lg bg-zinc-950 dark:bg-[#111113] border border-zinc-800 text-zinc-100 p-3.5 font-mono text-xs min-h-[116px] flex flex-col justify-between">
          <div className="space-y-1.5">
            <div className="text-[11px] text-zinc-400 flex items-center justify-between">
              <span>target: {current.targetModel}</span>
            </div>
            <p className={`leading-relaxed ${isError ? "text-amber-300" : "text-emerald-300"}`}>
              {streamedText}
              <span className="inline-block w-1.5 h-3.5 bg-white/80 align-middle ml-0.5 animate-pulse" />
            </p>
          </div>
          <div className="pt-2 mt-2 border-t border-zinc-800 text-[10px] text-zinc-400 flex items-center justify-between">
            <span>{current.worker}</span>
            <span>TTFC: {current.ttfcMs} ms</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 border-t border-zinc-200 dark:border-zinc-800 divide-x divide-zinc-200 dark:divide-zinc-800 bg-zinc-50/50 dark:bg-[#141417] text-center">
        <div className="py-2.5 px-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            TTFC
          </div>
          <div className="font-mono text-xs font-semibold text-zinc-950 dark:text-white tabular-nums mt-0.5">
            {current.ttfcMs} ms
          </div>
        </div>
        <div className="py-2.5 px-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            KV Cache
          </div>
          <div className="font-mono text-xs font-semibold text-zinc-950 dark:text-white tabular-nums mt-0.5">
            {current.kvCache}%
          </div>
        </div>
        <div className="py-2.5 px-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Inbound Ports
          </div>
          <div className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
            0 open
          </div>
        </div>
      </div>
    </div>
  );
}
