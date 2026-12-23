"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import ThemeToggle from "@/components/theme-toggle";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!password) return;
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      setBusy(false);
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data?.error || "Invalid administrator password.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setBusy(false);
      setError("Network error: Could not reach the authentication endpoint.");
    }
  }

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#111113] text-zinc-950 dark:text-zinc-50 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white dark:bg-[#18181b] border-b border-zinc-200 dark:border-zinc-800">
        <div className="w-full px-6 sm:px-10 lg:px-14 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-md bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h10a4 4 0 004-4 4 4 0 00-4-4 7 7 0 00-13 1 4 4 0 00-1 3z" />
              </svg>
            </span>
            <span className="font-bold text-base tracking-tight text-zinc-950 dark:text-zinc-50">CloudScale AI</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/"
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-3.5 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-950 dark:hover:text-white transition-colors"
            >
              &lt;- Back to Overview
            </Link>
          </div>
        </div>
      </header>

      {/* Full-Width 2-Column Split */}
      <main className="flex-1 w-full grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Security & Console Context */}
        <section className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-6 sm:px-10 lg:px-14 py-12 lg:py-16 flex flex-col justify-between gap-10">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#111113] px-3 py-1 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              <span>Protected Administrative Portal</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-zinc-950 dark:text-white leading-[1.06]">
              Manage GPU workers, API keys, and live telemetry.
            </h1>

            <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Sign in to inspect outbound-connected vLLM workers, monitor KV-cache pressure, issue SHA-256 hashed bearer keys, and audit per-key token metering.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-[#fafafa] dark:bg-[#111113] divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 dark:divide-zinc-800">
              <div className="p-4 space-y-1">
                <div className="font-mono text-xs font-bold text-zinc-950 dark:text-white">HMAC SHA-256</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">HttpOnly strict session cookie</div>
              </div>
              <div className="p-4 space-y-1">
                <div className="font-mono text-xs font-bold text-zinc-950 dark:text-white">5 req / 5 min</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">Per-IP login rate limiter (429)</div>
              </div>
              <div className="p-4 space-y-1">
                <div className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">Server-Only</div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">ADMIN_TOKEN never hits browser</div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#111113] p-4 max-w-2xl">
            <Image
              src="/images/hybrid-topology.svg"
              alt="CloudScale AI Control Plane and GPU Worker Topology"
              width={640}
              height={380}
              className="w-full h-auto rounded-lg border border-zinc-200 dark:border-zinc-800"
            />
          </div>
        </section>

        {/* Right: Sign-In Form */}
        <section className="lg:col-span-5 px-6 sm:px-10 lg:px-14 py-12 lg:py-16 flex items-center justify-center bg-[#fafafa] dark:bg-[#111113]">
          <div className="w-full max-w-md bg-white dark:bg-[#18181b] border border-zinc-200 dark:border-zinc-800 rounded-xl p-7 sm:p-9 space-y-6">
            <div className="space-y-1.5">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                CONSOLE AUTHENTICATION
              </span>
              <h2 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">Sign in</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Enter your <code className="font-mono bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded">DASHBOARD_PASSWORD</code> to unlock the control plane.
              </p>
            </div>

            <form onSubmit={submit} className="space-y-5">
              <div className="space-y-2">
                <label
                  htmlFor="dashboard-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
                >
                  Administrator Password
                </label>
                <div className="relative">
                  <input
                    id="dashboard-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter access password"
                    autoFocus
                    required
                    disabled={busy}
                    className="w-full pl-3.5 pr-16 py-2.5 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#111113] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    tabIndex={-1}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-xs font-semibold text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3.5 text-xs font-medium text-rose-800 dark:text-rose-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy || password.length === 0}
                className="w-full rounded-lg bg-zinc-950 dark:bg-zinc-100 py-2.5 px-4 text-sm font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {busy ? "Authenticating..." : "Sign in to Console"}
              </button>
            </form>

            <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>8-hour session TTL</span>
              <span className="font-mono">POST /api/login</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
