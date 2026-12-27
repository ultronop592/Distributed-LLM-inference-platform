"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import ThemeToggle from "@/components/theme-toggle";

type AuthMode = "signin" | "register" | "admin";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function switchMode(next: AuthMode) {
    setMode(next);
    setError(null);
    setPassword("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const endpoint = mode === "register" ? "/api/register" : "/api/login";
      const payload =
        mode === "register"
          ? { name, email, password }
          : mode === "admin"
            ? { mode: "admin", password }
            : { mode: "user", email, password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          user?: { role?: string };
        };
        const target = data?.user?.role === "admin" ? "/dashboard" : "/playground";
        router.push(target);
        router.refresh();
        return;
      }

      const data = await response.json().catch(() => ({}));
      setError(data.error ?? "Authentication failed");
    } catch {
      setError("Network error while reaching authentication service.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#111113] text-zinc-950 dark:text-zinc-50 flex flex-col">
      <header className="w-full border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b]">
        <div className="w-full px-6 sm:px-10 lg:px-14 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-md bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h10a4 4 0 004-4 4 4 0 00-4-4 7 7 0 00-13 1 4 4 0 00-1 3z" />
              </svg>
            </span>
            <span className="font-bold text-base tracking-tight">CloudScale AI</span>
          </Link>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/"
              className="text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors"
            >
              Back to Overview
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full px-6 sm:px-10 lg:px-14 py-12 flex items-center justify-center">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 border border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-[#18181b] overflow-hidden">
          <div className="lg:col-span-5 bg-zinc-50 dark:bg-[#141417] border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-zinc-800 p-8 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#18181b] px-3 py-1 text-xs font-mono text-zinc-700 dark:text-zinc-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                HS256 JWT Session
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
                Access CloudScale AI
              </h1>
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Create an account or sign in with your credentials. A signed JWT session cookie is issued automatically, and your account is provisioned with a dedicated backend API key—no manual key pasting required.
              </p>
            </div>

            <div className="space-y-3 border-t border-zinc-200 dark:border-zinc-800 pt-6">
              {[
                { label: "Session Token", value: "HS256 JWT (8h TTL, HttpOnly)" },
                { label: "Password Hashing", value: "scrypt + 16-byte random salt" },
                { label: "Playground Access", value: "Auto-provisioned backend key" },
                { label: "Abuse Protection", value: "Per-account sliding window" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between text-xs gap-4">
                  <span className="text-zinc-500 dark:text-zinc-400">{row.label}</span>
                  <span className="font-mono font-medium text-zinc-900 dark:text-zinc-200 text-right">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
            <div className="w-full max-w-md mx-auto space-y-6">
              <div
                className="grid grid-cols-3 p-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111113]"
                role="tablist"
                aria-label="Authentication mode"
              >
                {(
                  [
                    { id: "signin", label: "Sign In" },
                    { id: "register", label: "Create Account" },
                    { id: "admin", label: "Admin" },
                  ] as const
                ).map((tab) => {
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => switchMode(tab.id)}
                      className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950"
                          : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div>
                <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
                  {mode === "signin" && "Sign in to your account"}
                  {mode === "register" && "Create a new account"}
                  {mode === "admin" && "Operator master sign in"}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  {mode === "signin" &&
                    "Sign in with your email and password to stream completions and view telemetry."}
                  {mode === "register" &&
                    "Register with your email. We automatically issue a backend API key for your session."}
                  {mode === "admin" &&
                    "Authenticate with DASHBOARD_PASSWORD for full operator console access."}
                </p>
              </div>

              <form onSubmit={submit} className="space-y-4">
                {mode === "register" && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      autoComplete="name"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#111113] text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400 transition-colors"
                    />
                  </div>
                )}

                {mode !== "admin" && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
                    >
                      Email Address
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      required
                      autoComplete="email"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#111113] text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400 transition-colors"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
                    >
                      {mode === "admin" ? "Dashboard Password" : "Password"}
                    </label>
                    {mode === "register" && (
                      <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
                        min 8 chars
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        mode === "admin"
                          ? "Enter DASHBOARD_PASSWORD"
                          : mode === "register"
                            ? "Create a strong password"
                            : "Enter your password"
                      }
                      required
                      minLength={mode === "register" ? 8 : 1}
                      autoComplete={mode === "register" ? "new-password" : "current-password"}
                      autoFocus={mode === "admin"}
                      className="w-full px-3.5 py-2.5 pr-16 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#111113] text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 text-[11px] font-mono text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-200"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-lg bg-zinc-950 dark:bg-zinc-100 py-2.5 px-4 text-sm font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {busy
                    ? "Authenticating..."
                    : mode === "register"
                      ? "Create Account & Issue JWT"
                      : mode === "admin"
                        ? "Sign In as Operator"
                        : "Sign In with JWT"}
                </button>
              </form>

              <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span>
                  {mode === "signin"
                    ? "New to CloudScale?"
                    : mode === "register"
                      ? "Already registered?"
                      : "Standard user?"}
                </span>
                <button
                  type="button"
                  onClick={() => switchMode(mode === "signin" ? "register" : "signin")}
                  className="font-semibold text-zinc-950 dark:text-white hover:underline cursor-pointer"
                >
                  {mode === "signin" ? "Create an account" : "Sign in with email"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
