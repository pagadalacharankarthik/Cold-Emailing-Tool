import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HeaderNav } from "@/components/HeaderNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "FounderReach India | Cold Outreach for Indian Startups",
  description:
    "Match with Indian startup founders based on real background overlaps, write personalised emails, and track outreach.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 font-sans text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
            <Link
              href="/"
              className="flex items-center gap-2 text-sm font-semibold tracking-tight text-slate-900"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
                FR
              </span>
              <span>FounderReach India</span>
            </Link>

            <Suspense fallback={<div className="h-7 w-24" />}>
              <HeaderNav />
            </Suspense>
          </div>
        </header>

        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}
