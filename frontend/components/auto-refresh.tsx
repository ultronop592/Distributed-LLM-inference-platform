"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

export default function AutoRefresh({ seconds = 5 }: { seconds?: number }) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(true);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => {
      startTransition(() => {
        router.refresh();
      });
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds, enabled]);

  function handleManualRefresh() {
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-700 dark:text-zinc-300">
        <span
          className={`inline-block w-1.5 h-1.5 rounded-full ${
            enabled ? "bg-emerald-600" : "bg-zinc-400"
          }`}
        />
        <span className="font-mono text-[11px]">{enabled ? `${seconds}s` : "paused"}</span>
      </div>

      <button
        type="button"
        onClick={() => setEnabled((prev) => !prev)}
        className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
      >
        {enabled ? "Pause" : "Resume"}
      </button>

      <button
        type="button"
        onClick={handleManualRefresh}
        disabled={isPending}
        className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-950 dark:hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
      >
        {isPending ? "Syncing..." : "Refresh"}
      </button>
    </div>
  );
}
