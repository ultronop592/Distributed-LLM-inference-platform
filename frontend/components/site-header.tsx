import Link from "next/link";

import SignOut from "@/components/sign-out";
import ThemeToggle from "@/components/theme-toggle";

export type NavPage = "home" | "architecture" | "dashboard" | "playground" | "telemetry";

const NAV_ITEMS: { key: NavPage; href: string; label: string }[] = [
  { key: "home", href: "/", label: "Overview" },
  { key: "architecture", href: "/architecture", label: "Architecture" },
  { key: "dashboard", href: "/dashboard", label: "Console" },
  { key: "playground", href: "/playground", label: "Playground" },
  { key: "telemetry", href: "/telemetry", label: "Telemetry" },
];

export default function SiteHeader({
  active,
  authed,
  userLabel,
  rightSlot,
}: {
  active: NavPage;
  authed: boolean;
  userLabel?: string;
  rightSlot?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#18181b]/95 backdrop-blur-sm border-b border-zinc-200 dark:border-zinc-800">
      <div className="w-full px-6 sm:px-10 lg:px-14 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="w-8 h-8 rounded-md bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h10a4 4 0 004-4 4 4 0 00-4-4 7 7 0 00-13 1 4 4 0 00-1 3z" />
              </svg>
            </span>
            <span className="font-bold text-base tracking-tight text-zinc-950 dark:text-zinc-50">
              CloudScale AI
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const isCurrent = active === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    isCurrent
                      ? "bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {rightSlot}
          {authed && userLabel && (
            <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111113] text-[11px] font-mono text-zinc-700 dark:text-zinc-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {userLabel}
            </span>
          )}
          <ThemeToggle />
          {authed ? (
            <SignOut />
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-zinc-950 dark:bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white transition-colors"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>

      <nav
        className="md:hidden border-t border-zinc-200 dark:border-zinc-800 px-4 py-2 flex items-center gap-1 overflow-x-auto"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const isCurrent = active === item.key;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={isCurrent ? "page" : undefined}
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                isCurrent
                  ? "bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
