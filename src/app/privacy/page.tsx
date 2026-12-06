import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Plain-language summary of what FounderReach India stores, how CVs stay in your browser, and how to delete your data.",
};

export default function PrivacyPage() {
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
            Privacy Policy <em className="font-normal italic">in plain words</em>
          </h1>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-[var(--muted)]">
            <section>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                1. Your CV file never leaves your browser
              </h2>
              <p className="mt-1.5">
                When you upload a PDF CV on Step 1, it is parsed locally inside
                your browser using <code className="font-mono text-xs">pdfjs-dist</code>.
                The PDF file itself is never uploaded to or stored on our servers.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                2. What we store in your account
              </h2>
              <ul className="mt-1.5 list-disc space-y-1 pl-5">
                <li>
                  Your authentication email (managed by Supabase Auth).
                </li>
                <li>
                  Your confirmed profile facts (name, city, education, past
                  companies, skills, and sector interests) in{" "}
                  <code className="font-mono text-xs">profiles</code>.
                </li>
                <li>
                  Your saved outreach drafts, status updates, notes, and
                  shortlisted founders in{" "}
                  <code className="font-mono text-xs">outreach</code>,{" "}
                  <code className="font-mono text-xs">status_history</code>, and{" "}
                  <code className="font-mono text-xs">shortlist</code>.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                3. Who can see your data
              </h2>
              <p className="mt-1.5">
                Every user-owned table is protected by PostgreSQL Row-Level
                Security (<code className="font-mono text-xs">auth.uid() = user_id</code>).
                Other users and anonymous visitors cannot read or modify your
                profile, drafts, or tracker records.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                4. How to export or delete your data
              </h2>
              <p className="mt-1.5">
                You can export your data as JSON or CSV, or permanently delete
                your account and all associated rows from{" "}
                <Link href="/settings" className="font-medium text-[var(--primary)] underline">
                  Settings
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
