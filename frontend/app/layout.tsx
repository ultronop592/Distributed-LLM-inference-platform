import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CloudScale AI — Distributed LLM Serving Gateway",
  description: "Load-aware inference gateway, reverse-connected GPU workers, and multi-tenant telemetry console.",
};

const themeScript = `(function(){try{var t=localStorage.getItem('cs_theme');if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col font-sans bg-[#fafafa] text-zinc-950 dark:bg-[#111113] dark:text-zinc-50">
        {children}
      </body>
    </html>
  );
}
