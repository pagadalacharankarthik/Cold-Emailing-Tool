import type { Metadata } from "next";
import { Suspense } from "react";
import { LegacyHeader } from "@/components/LegacyHeader";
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
        <Suspense fallback={null}>
          <LegacyHeader />
        </Suspense>

        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}
