"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Stepper } from "@/components/Stepper";
import type { FounderMatch } from "@/lib/match";
import type { Founder, Startup, UserProfile } from "@/lib/types";

interface FounderDetailResponse {
  founder?: Founder;
  startup?: Startup;
  profile?: UserProfile | null;
  match?: FounderMatch | null;
  error?: string;
}

function FounderProfileContent() {
  const params = useParams<{ id: string }>();
  const founderId = params?.id ?? "";

  const [founder, setFounder] = useState<Founder | null>(null);
  const [startup, setStartup] = useState<Startup | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [match, setMatch] = useState<FounderMatch | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchFounder = useCallback(async () => {
    const res = await fetch(`/api/people/${encodeURIComponent(founderId)}`);
    const json = (await res.json()) as FounderDetailResponse;
    if (!res.ok) {
      throw new Error(json.error ?? "Failed to load founder profile.");
    }
    return json;
  }, [founderId]);

  const handleRetry = useCallback(async () => {
    if (!founderId) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const json = await fetchFounder();
      setFounder(json.founder ?? null);
      setStartup(json.startup ?? null);
      setProfile(json.profile ?? null);
      setMatch(json.match ?? null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Network error while loading founder profile."
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchFounder, founderId]);

  useEffect(() => {
    if (!founderId) return;
    let cancelled = false;

    fetchFounder()
      .then((json) => {
        if (cancelled) return;
        setFounder(json.founder ?? null);
        setStartup(json.startup ?? null);
        setProfile(json.profile ?? null);
        setMatch(json.match ?? null);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Network error while loading founder profile."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchFounder, founderId]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="space-y-6">
        <Stepper currentStep={3} founderId={founder?.id} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/people"
            className="text-xs font-medium text-slate-600 transition hover:text-slate-900"
          >
            ← Back to Ranked Founders
          </Link>
          {founder && (
            <Link
              href={`/email/${founder.id}`}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              Continue to Step 4: Review &amp; Send Email →
            </Link>
          )}
        </div>

        {isLoading && (
          <div className="space-y-4" aria-busy="true">
            <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        )}

        {!isLoading && errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-950"
          >
            <h1 className="text-base font-semibold">Founder unavailable</h1>
            <p className="mt-1 text-sm text-red-800">{errorMessage}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void handleRetry()}
                className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
              >
                Try Again
              </button>
              <Link
                href="/people"
                className="rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-900 hover:bg-red-100"
              >
                Return to Step 2
              </Link>
            </div>
          </div>
        )}

        {!isLoading && !errorMessage && (!founder || !startup) && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <h1 className="text-base font-semibold text-slate-900">
              Founder not found
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Select a founder from the ranked list to inspect their background.
            </p>
            <Link
              href="/people"
              className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Go to Step 2: Find People
            </Link>
          </div>
        )}

        {!isLoading && !errorMessage && founder && startup && (
          <>
            {/* Founder Header & Overlap Summary */}
            <section className="animate-fade-up rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
                    Step 3 of 5 · Profile View
                  </p>
                  <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                    {founder.name}
                  </h1>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {founder.role || "Founder"} at{" "}
                    <span className="font-semibold text-slate-900">
                      {startup.name}
                    </span>
                  </p>
                </div>

                {match ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-right">
                    <p className="text-[11px] font-medium text-emerald-700 uppercase">
                      Match Score
                    </p>
                    <p className="text-2xl font-bold text-emerald-900">
                      {match.score}
                    </p>
                  </div>
                ) : (
                  <Link
                    href="/start"
                    className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100"
                  >
                    Add your background in Step 1 to see overlaps
                  </Link>
                )}
              </div>

              {/* Real Overlaps */}
              <div className="mt-5">
                <h2 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  Overlap With Your Background
                </h2>
                {match ? (
                  <div className="mt-2.5 space-y-3">
                    <p className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800">
                      {match.reason}
                    </p>
                    {match.overlaps.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {match.overlaps.map((o, idx) => (
                          <span
                            key={`${o.kind}-${o.label}-${idx}`}
                            className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium capitalize text-emerald-800 ring-1 ring-emerald-200"
                          >
                            {o.kind}: {o.label}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        No direct college, company, skill/sector, or city
                        overlap for{" "}
                        <span className="font-medium">
                          {profile?.name || "your profile"}
                        </span>
                        .
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    Save your profile in Step 1 to compute real overlaps.
                  </p>
                )}
              </div>
            </section>

            {/* Founder Experience & Startup Details */}
            <div className="animate-fade-up-delay-1 grid gap-6 md:grid-cols-2">
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-base font-semibold text-slate-900">
                  Founder Background
                </h2>

                <dl className="mt-4 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs font-semibold text-slate-500 uppercase">
                      Education
                    </dt>
                    <dd className="mt-1 text-slate-800">
                      {founder.education || "Not listed in public sources"}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-semibold text-slate-500 uppercase">
                      Past Companies
                    </dt>
                    <dd className="mt-1.5">
                      {founder.past_companies.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {founder.past_companies.map((company) => (
                            <span
                              key={company}
                              className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                            >
                              {company}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-500">
                          Not listed in public sources
                        </span>
                      )}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-semibold text-slate-500 uppercase">
                      Interests &amp; Focus Areas
                    </dt>
                    <dd className="mt-1.5">
                      {founder.interests.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {founder.interests.map((interest) => (
                            <span
                              key={interest}
                              className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-800"
                            >
                              {interest}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-500">Not listed</span>
                      )}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-xs">
                  {founder.public_profile_url && (
                    <a
                      href={founder.public_profile_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-indigo-600 hover:underline"
                    >
                      Public Profile →
                    </a>
                  )}
                  <a
                    href={founder.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-slate-600 hover:text-slate-900 hover:underline"
                  >
                    Founder Source Link →
                  </a>
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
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

                <dl className="mt-4 space-y-4 text-sm">
                  <div>
                    <dt className="text-xs font-semibold text-slate-500 uppercase">
                      What They Build
                    </dt>
                    <dd className="mt-1 leading-relaxed text-slate-800">
                      {startup.description || "Not listed"}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-semibold text-slate-500 uppercase">
                      Why Work Here
                    </dt>
                    <dd className="mt-1 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                      {startup.why_work_here || "Not listed"}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-xs">
                  {startup.website && (
                    <a
                      href={startup.website}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-indigo-600 hover:underline"
                    >
                      Company Website →
                    </a>
                  )}
                  <a
                    href={startup.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-slate-600 hover:text-slate-900 hover:underline"
                  >
                    Startup Source Link →
                  </a>
                </div>
              </section>
            </div>

            <div className="flex justify-end">
              <Link
                href={`/email/${founder.id}`}
                className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                Draft Personalised Email for {founder.name} →
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

export default function FounderProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          <div className="space-y-4" aria-busy="true">
            <div className="h-14 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        </main>
      }
    >
      <FounderProfileContent />
    </Suspense>
  );
}
