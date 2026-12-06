import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "Plain-language terms for using FounderReach India responsibly.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] transition hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to home
        </Link>

        <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm sm:p-10">
          <span className="inline-block rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--muted)] uppercase">
            Simple Draft · Please Review
          </span>
          <h1 className="font-display mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
            Terms of Use <em className="font-normal italic">in plain words</em>
          </h1>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-[var(--muted)]">
            <section>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                1. Purpose of the tool
              </h2>
              <p className="mt-1.5">
                FounderReach India helps job seekers discover Indian startup
                founders based on shared background facts and draft concise,
                honest cold emails.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                2. Responsible outreach
              </h2>
              <p className="mt-1.5">
                You send real outreach emails from your own mailbox (Gmail,
                Outlook, or your mail app). Always verify facts and recipient
                addresses before sending, and respect recipients&apos; time and
                opt-out requests.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                3. Public startup information
              </h2>
              <p className="mt-1.5">
                Startup and founder summaries are compiled from public sources
                with attribution links. Email pattern indicators are best-effort
                signals, not guarantees of inbox deliverability.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                4. Availability &amp; contact
              </h2>
              <p className="mt-1.5">
                This application is provided as-is on free-tier infrastructure.
                For questions or removal requests, reach out via the contact
                link in the footer.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
