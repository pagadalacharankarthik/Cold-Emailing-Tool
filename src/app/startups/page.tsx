import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  getSupabaseAnonClient,
  isSupabasePublicConfigured,
} from "@/lib/supabase";
import type { Founder, StartupWithFounders } from "@/lib/types";

function StartupsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2" aria-busy="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="h-5 w-40 rounded bg-slate-200" />
          <div className="mt-2 h-4 w-28 rounded bg-slate-100" />
          <div className="mt-4 h-12 w-full rounded bg-slate-100" />
          <div className="mt-4 space-y-2">
            <div className="h-10 w-full rounded bg-slate-100" />
            <div className="h-10 w-full rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

async function StartupsList() {
  await connection();

  if (!isSupabasePublicConfigured()) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
        <h2 className="text-base font-semibold">
          Supabase environment variables are not set
        </h2>
        <p className="mt-1 text-sm text-amber-900">
          Copy <code className="rounded bg-amber-100 px-1.5 py-0.5">.env.example</code>{" "}
          to <code className="rounded bg-amber-100 px-1.5 py-0.5">.env.local</code>,
          add <code className="rounded bg-amber-100 px-1.5 py-0.5">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>,
          and <code className="rounded bg-amber-100 px-1.5 py-0.5">SUPABASE_SERVICE_ROLE_KEY</code>,
          run <code className="rounded bg-amber-100 px-1.5 py-0.5">supabase/schema.sql</code>{" "}
          in the Supabase SQL Editor, and run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5">npm run import</code>.
        </p>
      </div>
    );
  }

  let rows: StartupWithFounders[] = [];
  let errorMessage: string | null = null;

  try {
    const supabase = getSupabaseAnonClient();
    const { data, error } = await supabase
      .from("startups")
      .select(
        `
        id,
        name,
        domain,
        sector,
        stage,
        city,
        description,
        website,
        why_work_here,
        source_url,
        founders (
          id,
          startup_id,
          name,
          role,
          education,
          past_companies,
          interests,
          public_profile_url,
          email_guess,
          email_status,
          source_url
        )
      `
      )
      .order("name", { ascending: true });

    if (error) {
      errorMessage = error.message;
    } else {
      rows = (data ?? []) as StartupWithFounders[];
    }
  } catch (err) {
    errorMessage =
      err instanceof Error ? err.message : "Failed to query Supabase.";
  }

  if (errorMessage) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-950">
        <h2 className="text-base font-semibold">Database query error</h2>
        <p className="mt-1 text-sm text-red-800">{errorMessage}</p>
        <p className="mt-2 text-xs text-red-700">
          Confirm you ran <code>supabase/schema.sql</code> in the Supabase SQL
          Editor (including the public <code>SELECT</code> RLS policies).
        </p>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <h2 className="text-base font-semibold text-slate-900">
          No startups in Supabase yet
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Your Supabase connection works, and the <code>startups</code> table
          is empty. Run <code>npm run import</code> to load{" "}
          <code>data/startups.csv</code> and <code>data/founders.csv</code>.
        </p>
      </div>
    );
  }

  const totalFounders = rows.reduce(
    (sum, startup) => sum + (startup.founders?.length ?? 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        <span>
          Connected to Supabase via public RLS read policy:{" "}
          <strong>{rows.length} startups</strong> and{" "}
          <strong>{totalFounders} founders</strong> loaded.
        </span>
        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
          Live DB Read Verified
        </span>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {rows.map((startup) => {
          const founders: Founder[] = [...(startup.founders ?? [])].sort(
            (a, b) => a.name.localeCompare(b.name)
          );

          return (
            <article
              key={startup.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      {startup.name}
                    </h2>
                    <p className="text-xs text-slate-500">{startup.domain}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {startup.sector && (
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                        {startup.sector}
                      </span>
                    )}
                    {startup.stage && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {startup.stage}
                      </span>
                    )}
                    {startup.city && (
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700">
                        {startup.city}
                      </span>
                    )}
                  </div>
                </div>

                {startup.description && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">
                    {startup.description}
                  </p>
                )}

                {startup.why_work_here && (
                  <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <span className="font-medium text-slate-800">
                      Why work here:{" "}
                    </span>
                    {startup.why_work_here}
                  </p>
                )}

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Founders ({founders.length})
                  </h3>

                  {founders.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">
                      No founders linked yet.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2.5">
                      {founders.map((founder) => (
                        <li
                          key={founder.id}
                          className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-semibold text-slate-900">
                                {founder.name}
                              </span>
                              {founder.role && (
                                <span className="text-slate-600">
                                  {" "}
                                  · {founder.role}
                                </span>
                              )}
                            </div>
                            {founder.email_guess && (
                              <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600 ring-1 ring-slate-200">
                                {founder.email_guess} ({founder.email_status})
                              </span>
                            )}
                          </div>

                          {founder.education && (
                            <p className="mt-1 text-slate-600">
                              <span className="font-medium text-slate-700">
                                Education:
                              </span>{" "}
                              {founder.education}
                            </p>
                          )}

                          {founder.past_companies.length > 0 && (
                            <p className="mt-1 text-slate-600">
                              <span className="font-medium text-slate-700">
                                Past:
                              </span>{" "}
                              {founder.past_companies.join(", ")}
                            </p>
                          )}

                          {founder.interests.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {founder.interests.map((interest) => (
                                <span
                                  key={interest}
                                  className="rounded bg-white px-1.5 py-0.5 text-[11px] text-slate-600 ring-1 ring-slate-200"
                                >
                                  {interest}
                                </span>
                              ))}
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                {startup.website ? (
                  <a
                    href={startup.website}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
                  >
                    Visit website
                  </a>
                ) : (
                  <span />
                )}
                <a
                  href={startup.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-500 hover:text-slate-700 hover:underline"
                >
                  Verified source
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default function StartupsPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Database Connection Check
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Indian Startups &amp; Founders Pool
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Loaded directly from Supabase using the public read-only RLS
              policy.
            </p>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-100"
          >
            Back to Home
          </Link>
        </header>

        <Suspense fallback={<StartupsSkeleton />}>
          <StartupsList />
        </Suspense>
      </div>
    </main>
  );
}
