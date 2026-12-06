import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "FounderReach India | Cold-Emailing Tool for Indian Startups",
  description:
    "Deterministic, fact-checked cold outreach for job seekers targeting startups in India.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 font-sans text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
            <Link
              href="/start"
              className="flex items-center gap-2 text-sm font-semibold tracking-tight text-slate-900"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
                FR
              </span>
              <span>FounderReach India</span>
            </Link>

            <nav className="flex items-center gap-4 text-xs sm:text-sm">
              <Link
                href="/start"
                className="font-medium text-slate-600 transition hover:text-slate-900"
              >
                Your Background
              </Link>
              <Link
                href="/startups"
                className="font-medium text-slate-600 transition hover:text-slate-900"
              >
                Startup Pool
              </Link>
            </nav>
          </div>
        </header>

        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}
