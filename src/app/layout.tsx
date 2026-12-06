import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FounderReach India | Cold Outreach for Indian Startups",
  description:
    "Match with Indian startup founders based on real background overlaps, write personalised emails, and track outreach.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="dark" className="h-full antialiased">
      <body className="min-h-full bg-[#0A0B10] font-sans text-[#F8FAFC] selection:bg-violet-500/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
