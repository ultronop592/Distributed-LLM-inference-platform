import { redirect } from "next/navigation";

import PlaygroundClient from "@/components/playground-client";
import SiteHeader from "@/components/site-header";
import { loadDashboard } from "@/lib/gateway";
import { getSession } from "@/lib/session";
import { findUserById } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function PlaygroundPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const data = await loadDashboard();
  const connectedModels = Array.from(
    new Set(data.workers.flatMap((w) => w.models)),
  ).sort();
  const userRecord = session.role === "user" ? findUserById(session.sub) : null;

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#111113] text-zinc-950 dark:text-zinc-50 flex flex-col">
      <SiteHeader active="playground" authed={true} userLabel={session.name} />

      <main className="flex-1 w-full px-6 sm:px-10 lg:px-14 py-8 sm:py-10 space-y-8">
        <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              INFERENCE PLAYGROUND
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white mt-1">
              Test Live Streaming Completions
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
              Send authenticated SSE requests through the gateway to connected vLLM workers and measure TTFC.
            </p>
          </div>
          <div className="font-mono text-xs px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] text-zinc-700 dark:text-zinc-300">
            {data.workers.length} worker(s) online
          </div>
        </div>

        <PlaygroundClient
          connectedModels={connectedModels}
          userEmail={session.email}
          keyPrefix={userRecord?.keyPrefix ?? null}
        />
      </main>
    </div>
  );
}
