"use client";

import { type FormEvent, useRef, useState } from "react";

const PRESETS = [
  {
    label: "Short Prompt (auto -> small)",
    model: "auto",
    prompt: "Explain KV cache in one sentence.",
  },
  {
    label: "Long Prompt (auto -> large)",
    model: "auto",
    prompt:
      "Summarize the operational benefits of separating a cloud FastAPI gateway from local GPU workers connected over outbound WebSockets, including bounded queue backpressure, key caching, and Prometheus observability: " +
      "The quick brown fox jumps over the lazy dog. ".repeat(12),
  },
  {
    label: "Direct 0.5B Model",
    model: "Qwen/Qwen2.5-0.5B-Instruct",
    prompt: "Explain gravity in three sentences.",
  },
];

export default function PlaygroundClient({
  connectedModels,
  userEmail,
  keyPrefix,
}: {
  connectedModels: string[];
  userEmail: string;
  keyPrefix: string | null;
}) {
  const [models, setModels] = useState<string[]>(connectedModels);
  const [refreshingModels, setRefreshingModels] = useState(false);
  const [useCustomKey, setUseCustomKey] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(connectedModels[0] ?? "Qwen/Qwen2.5-0.5B-Instruct");
  const [maxTokens, setMaxTokens] = useState(128);
  const [prompt, setPrompt] = useState("Explain KV cache in one sentence.");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ttfcMs, setTtfcMs] = useState<number | null>(null);
  const [totalMs, setTotalMs] = useState<number | null>(null);
  const [usage, setUsage] = useState<{ prompt_tokens?: number; completion_tokens?: number } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const modelChoices = Array.from(
    new Set(["auto", "Qwen/Qwen2.5-0.5B-Instruct", "Qwen/Qwen2.5-1.5B-Instruct-AWQ", ...models]),
  );

  async function refreshModels() {
    setRefreshingModels(true);
    try {
      const res = await fetch("/api/models", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { models?: string[] };
        if (Array.isArray(data.models) && data.models.length > 0) {
          setModels(data.models);
        }
      }
    } catch {
      // keep existing model list
    } finally {
      setRefreshingModels(false);
    }
  }

  function stopStream() {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
  }

  async function copyOutput() {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function runCompletion(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setOutput("");
    setTtfcMs(null);
    setTotalMs(null);
    setUsage(null);

    const controller = new AbortController();
    abortRef.current = controller;
    const started = performance.now();
    let firstChunkAt: number | null = null;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(useCustomKey && apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
          model,
          prompt,
          maxTokens,
        }),
      });

      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => ({}));
        const msg =
          data?.error?.message ?? data?.error ?? `Gateway returned HTTP ${response.status}`;
        setError(String(msg));
        setBusy(false);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const parsed = JSON.parse(payload);
            const delta = parsed?.choices?.[0]?.delta?.content;
            if (typeof delta === "string" && delta.length > 0) {
              if (firstChunkAt === null) {
                firstChunkAt = Math.round(performance.now() - started);
                setTtfcMs(firstChunkAt);
              }
              setOutput((prev) => prev + delta);
            }
            if (parsed?.usage) {
              setUsage(parsed.usage);
            }
          } catch {
            // ignore partial SSE chunks
          }
        }
      }

      setTotalMs(Math.round(performance.now() - started));
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setError("Network error while streaming completion from gateway.");
      }
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <form
        onSubmit={runCompletion}
        className="lg:col-span-5 bg-white dark:bg-[#18181b] border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-zinc-950 dark:text-white">Request Configuration</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Streams directly through <code className="font-mono">POST /v1/chat/completions</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={refreshModels}
            disabled={refreshingModels}
            className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#111113] text-[11px] font-mono text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-600 disabled:opacity-50 cursor-pointer"
          >
            {refreshingModels ? "Syncing..." : "Sync Models"}
          </button>
        </div>

        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111113] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate">
                {userEmail}
              </span>
              {keyPrefix && (
                <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white dark:bg-[#18181b] border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300">
                  {keyPrefix}...
                </code>
              )}
            </div>
            <button
              type="button"
              onClick={() => setUseCustomKey((prev) => !prev)}
              className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white shrink-0 cursor-pointer"
            >
              {useCustomKey ? "Use Session Key" : "Custom Key"}
            </button>
          </div>

          {!useCustomKey ? (
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Authenticated via JWT session. Your backend API key is attached server-side automatically.
            </p>
          ) : (
            <input
              id="pg-apikey"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste override key (csk_...)"
              required
              className="w-full px-3 py-1.5 text-xs font-mono rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
            />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="pg-model" className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Model
            </label>
            <select
              id="pg-model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#111113] text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
            >
              {modelChoices.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pg-tokens" className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Max Tokens
            </label>
            <input
              id="pg-tokens"
              type="number"
              min={1}
              max={1024}
              value={maxTokens}
              onChange={(e) => setMaxTokens(Number(e.target.value) || 64)}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#111113] text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
            />
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            Quick Presets
          </span>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setModel(p.model);
                  setPrompt(p.prompt);
                }}
                className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#111113] text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-600 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="pg-prompt" className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            Prompt ({prompt.length} chars)
          </label>
          <textarea
            id="pg-prompt"
            rows={5}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#111113] text-zinc-950 dark:text-white focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
          />
        </div>

        <div className="flex items-center gap-2.5">
          {busy ? (
            <button
              type="button"
              onClick={stopStream}
              className="flex-1 rounded-lg bg-rose-600 hover:bg-rose-700 py-2.5 px-4 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              Stop Stream
            </button>
          ) : (
            <button
              type="submit"
              disabled={!prompt.trim() || (useCustomKey && !apiKey.trim())}
              className="flex-1 rounded-lg bg-zinc-950 dark:bg-zinc-100 py-2.5 px-4 text-sm font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Send Streaming Request
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setOutput("");
              setError(null);
              setTtfcMs(null);
              setTotalMs(null);
              setUsage(null);
            }}
            className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#18181b] py-2.5 px-4 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-600 cursor-pointer"
          >
            Clear
          </button>
        </div>
      </form>

      <div className="lg:col-span-7 flex flex-col gap-5">
        <div className="grid grid-cols-3 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-[#18181b] divide-x divide-zinc-200 dark:divide-zinc-800 overflow-hidden">
          <div className="p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              TTFC
            </div>
            <div className="font-mono text-xl font-bold text-zinc-950 dark:text-white tabular-nums mt-1">
              {ttfcMs !== null ? `${ttfcMs} ms` : "—"}
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Total Time
            </div>
            <div className="font-mono text-xl font-bold text-zinc-950 dark:text-white tabular-nums mt-1">
              {totalMs !== null ? `${totalMs} ms` : "—"}
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Tokens (In / Out)
            </div>
            <div className="font-mono text-xl font-bold text-zinc-950 dark:text-white tabular-nums mt-1">
              {usage ? `${usage.prompt_tokens ?? 0} / ${usage.completion_tokens ?? 0}` : "—"}
            </div>
          </div>
        </div>

        <div className="flex-1 bg-white dark:bg-[#18181b] border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 flex flex-col space-y-3 min-h-[340px]">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Streamed Output
            </span>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                {busy ? "streaming..." : "idle"}
              </span>
              {output && (
                <button
                  type="button"
                  onClick={copyOutput}
                  className="px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 text-[11px] font-mono text-zinc-600 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-600 cursor-pointer"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3.5 text-xs font-medium text-rose-800 dark:text-rose-200">
              {error}
            </div>
          )}

          <div className="flex-1 font-mono text-sm leading-relaxed text-zinc-900 dark:text-zinc-100 whitespace-pre-wrap">
            {output || (
              <span className="text-zinc-400 dark:text-zinc-500">
                Tokens streamed from the GPU worker via the gateway will appear here.
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
