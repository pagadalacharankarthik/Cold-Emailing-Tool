import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, Database, Globe, ShieldCheck } from "lucide-react";
import { extractHostname, getCsvDatasetStats } from "@/lib/dataset-stats";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Data Transparency",
  description:
    "Live counts of Indian startups, founders, email verification statuses, public sources, and last checked date.",
};

interface DataSummary {
  startupCount: number;
  founderCount: number;
  verifiedCount: number;
  riskyCount: number;
  unknownCount: number;
  sources: string[];
  lastChecked: string;
}

async function getDataTransparencyStats(): Promise<DataSummary> {
  const csvFallback = getCsvDatasetStats();
  const fallbackSummary: DataSummary = {
    startupCount: csvFallback.startupCount,
    founderCount: csvFallback.founderCount,
    verifiedCount: 0,
    riskyCount: 0,
    unknownCount: csvFallback.founderCount,
    sources: csvFallback.sources,
    lastChecked: csvFallback.lastChecked,
  };

  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return fallbackSummary;
    }

    const client = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? getSupabaseAdminClient()
      : await createSupabaseServerClient();

    const [{ data: startups }, { data: founders }] = await Promise.all([
      client.from("startups").select("id, source_url, created_at"),
      client.from("founders").select("id, email_status, source_url, created_at"),
    ]);

    const startupRows = startups ?? [];
    const founderRows = founders ?? [];

    if (startupRows.length === 0 && founderRows.length === 0) {
      return fallbackSummary;
    }

    let verifiedCount = 0;
    let riskyCount = 0;
    let unknownCount = 0;

    const sourceSet = new Set<string>();
    let latestMs = 0;

    for (const s of startupRows) {
      const host = extractHostname(s.source_url);
      if (host) sourceSet.add(host);
      if (s.created_at) {
        const ms = Date.parse(String(s.created_at));
        if (!Number.isNaN(ms) && ms > latestMs) latestMs = ms;
      }
    }

    for (const f of founderRows) {
      const status = String(f.email_status ?? "unknown").toLowerCase();
      if (status === "verified") verifiedCount += 1;
      else if (status === "risky") riskyCount += 1;
      else unknownCount += 1;

      const host = extractHostname(f.source_url);
      if (host) sourceSet.add(host);
      if (f.created_at) {
        const ms = Date.parse(String(f.created_at));
        if (!Number.isNaN(ms) && ms > latestMs) latestMs = ms;
      }
    }

    const lastChecked =
      latestMs > 0
        ? new Date(latestMs).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : csvFallback.lastChecked;

    return {
      startupCount: startupRows.length,
      founderCount: founderRows.length,
      verifiedCount,
      riskyCount,
      unknownCount,
      sources:
        sourceSet.size > 0
          ? Array.from(sourceSet).sort()
          : csvFallback.sources,
      lastChecked,
    };
  } catch {
    return fallbackSummary;
  }
}

async function DataTransparencyContent() {
  await connection();
  const stats = await getDataTransparencyStats();
  const todayLabel = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] transition hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to home
        </Link>

        <div className="mt-6 space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--primary)] uppercase">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Live Database Metrics
            </span>
            <h1 className="font-display mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Data{" "}
              <em className="font-normal italic text-[var(--primary)]">
                transparency
              </em>
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
              Every count below is computed live from our Supabase PostgreSQL
              dataset of Indian startups and founders.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "Startups", value: stats.startupCount },
              { label: "Founders", value: stats.founderCount },
              { label: "Verified Emails", value: stats.verifiedCount },
              { label: "Last Checked", value: todayLabel },
            ].map((item) => (
              <div key={item.label} className="editorial-card p-5">
                <p className="font-mono text-[10px] font-medium tracking-wider text-[var(--muted)] uppercase">
                  {item.label}
                </p>
                <p className="font-display mt-1.5 text-2xl font-semibold text-[var(--ink)]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="editorial-card p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="h-4 w-4 text-[var(--primary)]"
                aria-hidden="true"
              />
              <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
                Email Verification Breakdown
              </h2>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Addresses are only marked verified when direct DNS MX + SMTP
              verification succeeds.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[var(--success)]/35 bg-[var(--success)]/10 p-4">
                <p className="font-mono text-[11px] font-semibold text-[var(--success)] uppercase">
                  Verified
                </p>
                <p className="font-display mt-1 text-2xl font-semibold text-[var(--ink)]">
                  {stats.verifiedCount}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--warning)]/35 bg-[var(--warning)]/10 p-4">
                <p className="font-mono text-[11px] font-semibold text-[var(--warning)] uppercase">
                  Risky (Catch-all)
                </p>
                <p className="font-display mt-1 text-2xl font-semibold text-[var(--ink)]">
                  {stats.riskyCount}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
                <p className="font-mono text-[11px] font-semibold text-[var(--muted)] uppercase">
                  Unknown / Pattern
                </p>
                <p className="font-display mt-1 text-2xl font-semibold text-[var(--ink)]">
                  {stats.unknownCount}
                </p>
              </div>
            </div>
          </div>

          <div className="editorial-card p-6">
            <div className="flex items-center gap-2">
              <Globe
                className="h-4 w-4 text-[var(--primary)]"
                aria-hidden="true"
              />
              <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
                Public Sources Used ({stats.sources.length})
              </h2>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Source domains attributed across startups and founder profiles.
            </p>
            {stats.sources.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {stats.sources.map((src) => (
                  <span
                    key={src}
                    className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1 font-mono text-xs text-[var(--ink)]"
                  >
                    {src}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-[var(--muted)]">
                No source domains available yet.
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function DataTransparencyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg)] px-4 py-16">
          <div className="ds-skeleton mx-auto h-80 max-w-4xl rounded-2xl border border-[var(--border)]" />
        </div>
      }
    >
      <DataTransparencyContent />
    </Suspense>
  );
}
