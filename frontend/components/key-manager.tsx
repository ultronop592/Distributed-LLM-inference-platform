"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

export type KeyRow = {
  id: number;
  name: string;
  prefix: string;
  created: string;
  revoked: boolean;
  requests: number;
  promptTokens: number;
  completionTokens: number;
};

function messageFrom(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "error" in data) {
    const error = (data as { error: unknown }).error;
    if (typeof error === "string") {
      return error;
    }
    if (error && typeof error === "object" && "message" in error) {
      return String((error as { message: unknown }).message);
    }
  }
  return fallback;
}

function formatNumber(num: number): string {
  return new Intl.NumberFormat("en-US").format(num);
}

export default function KeyManager({ keys }: { keys: KeyRow[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [revokingId, setRevokingId] = useState<number | null>(null);

  async function createKey(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    setCreatedKey(null);
    setCopiedKey(false);

    try {
      const response = await fetch("/api/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      setBusy(false);
      if (!response.ok) {
        setError(messageFrom(data, "Failed to create API key"));
        return;
      }
      setCreatedKey(data.key);
      setName("");
      router.refresh();
    } catch {
      setBusy(false);
      setError("Network error: Could not reach gateway API");
    }
  }

  async function revoke(id: number, keyName: string) {
    if (!confirm(`Revoke key "${keyName}"? All requests using this key will be rejected immediately.`)) {
      return;
    }
    setError(null);
    setRevokingId(id);
    try {
      const response = await fetch(`/api/keys?id=${id}`, { method: "DELETE" });
      setRevokingId(null);
      if (!response.ok) {
        setError("Failed to revoke key on gateway");
      }
      router.refresh();
    } catch {
      setRevokingId(null);
      setError("Network error while attempting revocation");
    }
  }

  function handleCopyKey() {
    if (!createdKey) return;
    navigator.clipboard.writeText(createdKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  }

  const sampleKey = createdKey || (keys.find((k) => !k.revoked)?.prefix ? `${keys.find((k) => !k.revoked)?.prefix}...` : "csk_your_key_here");
  const curlExample = `curl http://localhost:8080/v1/chat/completions \\
  -H "Authorization: Bearer ${sampleKey}" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "Qwen/Qwen2.5-0.5B-Instruct", "messages": [{"role": "user", "content": "Hello!"}], "stream": true}'`;

  function handleCopyCurl() {
    navigator.clipboard.writeText(curlExample);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  }

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-[#18181b] rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-zinc-950 dark:text-white tracking-tight">API Key Management</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Generate SHA-256 hashed bearer tokens for OpenAI-compatible completions.
          </p>
        </div>

        <form onSubmit={createKey} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Key label, e.g. web-app-prod, benchmark-run"
            maxLength={64}
            disabled={busy}
            className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#111113] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400 transition-colors"
          />

          <button
            type="submit"
            disabled={busy || name.trim().length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-950 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
          >
            {busy ? "Generating..." : "Create Secret Key"}
          </button>
        </form>

        {error && (
          <div className="rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-800 dark:text-rose-200">
            {error}
          </div>
        )}

        {createdKey && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-amber-950 dark:text-amber-200">
                Save your secret API key now — it will not be shown again.
              </span>
              <button
                type="button"
                onClick={() => setCreatedKey(null)}
                className="text-xs font-medium text-amber-900 dark:text-amber-300 hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-zinc-950 dark:bg-[#111113] border border-zinc-800 rounded-lg p-3">
              <code className="flex-1 font-mono text-xs text-emerald-400 break-all select-all">
                {createdKey}
              </code>
              <button
                type="button"
                onClick={handleCopyKey}
                className="rounded-md bg-white/10 hover:bg-white/20 text-white text-xs font-medium px-3 py-1.5 transition-colors cursor-pointer shrink-0"
              >
                {copiedKey ? "Copied" : "Copy Key"}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-[#18181b] rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">Provisioned Keys</h3>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
            {keys.filter((k) => !k.revoked).length} active
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-zinc-50/70 dark:bg-[#141417] border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                <th className="py-3 px-4">Label</th>
                <th className="py-3 px-4">Prefix</th>
                <th className="py-3 px-4">Created</th>
                <th className="py-3 px-4 text-right">Requests</th>
                <th className="py-3 px-4 text-right">Prompt Tokens</th>
                <th className="py-3 px-4 text-right">Completion Tokens</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
              {keys.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center text-zinc-500 dark:text-zinc-400 text-xs">
                    No API keys created yet.
                  </td>
                </tr>
              ) : (
                keys.map((key) => (
                  <tr key={key.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                    <td className="py-3 px-4 font-medium text-zinc-950 dark:text-white">{key.name}</td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700">
                        {key.prefix}...
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                      {key.created}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                      {formatNumber(key.requests)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                      {formatNumber(key.promptTokens)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                      {formatNumber(key.completionTokens)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {key.revoked ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">
                          Revoked
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => revoke(key.id, key.name)}
                          disabled={revokingId === key.id}
                          className="rounded px-2.5 py-1 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-rose-200 dark:border-rose-800 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {revokingId === key.id ? "Revoking..." : "Revoke"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white dark:bg-[#18181b] rounded-xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-zinc-950 dark:text-white font-semibold text-sm">cURL Quick Test</span>
            <span className="text-[11px] bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 px-2 py-0.5 rounded font-mono">
              /v1/chat/completions
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopyCurl}
            className="text-xs text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white font-medium px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 transition-colors cursor-pointer"
          >
            {copiedCurl ? "Copied" : "Copy cURL"}
          </button>
        </div>
        <div className="bg-zinc-950 dark:bg-[#111113] border border-zinc-800 rounded-lg p-3.5 overflow-x-auto text-zinc-100 font-mono text-xs">
          <pre>{curlExample}</pre>
        </div>
      </div>
    </section>
  );
}
