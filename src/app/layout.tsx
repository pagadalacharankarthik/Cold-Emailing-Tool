import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF7F2" },
    { media: "(prefers-color-scheme: dark)", color: "#101218" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://cold-emailing-tool-01.vercel.app"
  ),
  title: {
    default: "FounderReach India | Cold Outreach for Indian Startups",
    template: "%s | FounderReach India",
  },
  description:
    "Match with Indian startup founders on verified background overlaps, write short fact-grounded emails, and track outreach.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    title: "FounderReach India | Cold Outreach for Indian Startups",
    description:
      "Match with Indian startup founders on verified background overlaps, write short fact-grounded emails, and track outreach.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FounderReach India | Cold Outreach for Indian Startups",
    description:
      "Match with Indian startup founders on verified background overlaps, write short fact-grounded emails, and track outreach.",
  },
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('fr_theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = saved === 'light' || saved === 'dark' ? saved : (prefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-[var(--bg)] font-sans text-[var(--ink)] selection:bg-[#0F7B6C]/20">
        {children}
      </body>
    </html>
  );
}
