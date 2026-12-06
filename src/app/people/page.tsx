"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Stepper } from "@/components/Stepper";
import type { FounderMatch } from "@/lib/match";
import { getOrCreateClientSessionId } from "@/lib/session-client";
import type { UserProfile } from "@/lib/types";

interface PeopleResponse {
  profile: UserProfile | null;
  matches: FounderMatch[];
  sectors: string[];
  cities: string[];
  error?: string;
}

function scoreBadgeStyle(score: number): string {
  if (score >= 6) {
    return "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200";
  }
  if (score >= 3) {
    return "bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200";
  }
  if (score > 0) {
    return "bg-sky-50 text-sky-800 ring-1 ring-sky-200";
  }
  return "bg-slate-100 text-slate-600 ring-1 ring-slate-200";
}

export default function PeoplePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [matches, setMatches] = useState<FounderMatch[]>([]);
  const [sectors, setSectors] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);

  const [selectedSector, setSelectedSector] = useState("ALL");
  const [selectedCity, setSelectedCity] = useState("ALL");

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchMatches = useCallback(async () => {
    const sessionId = getOrCreateClientSessionId();
    const res = await fetch(
      `/api/people?session_id=${encodeURIComponent(sessionId)}`
    );
    const json = (await res.json()) as PeopleResponse;
    if (!res.ok) {
      throw new Error(json.error ?? "Failed to load ranked founders.");
    }
    return json;
  }, []);

  const handleRetry = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const json = await fetchMatches();
      setProfile(json.profile ?? null);
      setMatches(json.matches ?? []);
      setSectors(json.sectors ?? []);
      setCities(json.cities ?? []);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Network error while loading ranked founders."
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchMatches]);

  useEffect(() => {
    let cancelled = false;
    fetchMatches()
      .then((json) => {
        if (cancelled) return;
        setProfile(json.profile ?? null);
        setMatches(json.matches ?? []);
        setSectors(json.sectors ?? []);
        setCities(json.cities ?? []);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Network error while loading ranked founders."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchMatches]);

  const filteredMatches = useMemo(() => {
    return matches.filter((match) => {
      if (selectedSector !== "ALL" && match.startup.sector !== selectedSector) {
        return false;
      }
      if (selectedCity !== "ALL" && match.startup.city !== selectedCity) {
        return false;
      }
      return true;
    });
  }, [matches, selectedSector, selectedCity]);

  const directOverlapCount = useMemo(
    () => filteredMatches.filter((m) => m.score > 0).length,
    [filteredMatches]
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="space-y-6">
        <Stepper currentStep={2} />

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Step 2 of 5 · Find the Right People
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Ranked Indian Startup Founders
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Scored deterministically from your saved background (+3 college,
              +3 past company, +2 skill/interest, +1 city).
            </p>
          </div>
          <Link
            href="/start"
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-100"
          >
            Edit Background
          </Link>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="space-y-4" aria-busy="true">
            <div className="h-14 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="grid gap-4 md:grid-cols-2">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
                />
              ))}
            </div>
          </div>
        )}

        {/* Error state */}
        {!isLoading && errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-950"
          >
            <h2 className="text-base font-semibold">
              Could not load founder recommendations
            </h2>
            <p className="mt-1 text-sm text-red-800">{errorMessage}</p>
            <button
              type="button"
              onClick={() => void handleRetry()}
              className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-800"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty state: no saved profile */}
        {!isLoading && !errorMessage && !profile && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
            <h2 className="text-lg font-semibold text-slate-900">
              Add your background first
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              We need your education, past companies, skills, or interests to
              score and rank founders from your Indian startups pool.
            </p>
            <Link
              href="/start"
              className="mt-5 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              Go to Step 1: Add Background →
            </Link>
          </div>
        )}

        {/* Populated ranked results */}
        {!isLoading && !errorMessage && profile && (
          <>
            {/* Profile summary + filters */}
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs text-slate-600">
                  Matching for{" "}
                  <span className="font-semibold text-slate-900">
                    {profile.name || "Your Profile"}
                  </span>{" "}
                  · Showing <strong>{filteredMatches.length}</strong> founders (
                  <strong>{directOverlapCount}</strong> with direct overlaps)
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <label htmlFor="filter-sector" className="sr-only">
                      Filter by sector
                    </label>
                    <select
                      id="filter-sector"
                      value={selectedSector}
                      onChange={(event) => setSelectedSector(event.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="ALL">All sectors</option>
                      {sectors.map((sector) => (
                        <option key={sector} value={sector}>
                          {sector}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="filter-city" className="sr-only">
                      Filter by city
                    </label>
                    <select
                      id="filter-city"
                      value={selectedCity}
                      onChange={(event) => setSelectedCity(event.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="ALL">All cities</option>
                      {cities.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>

                  {(selectedSector !== "ALL" || selectedCity !== "ALL") && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSector("ALL");
                        setSelectedCity("ALL");
                      }}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Empty filter state */}
            {filteredMatches.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                <h2 className="text-base font-semibold text-slate-900">
                  No founders match the selected filters
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Try clearing your sector or city filter to see all ranked
                  founders.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSector("ALL");
                    setSelectedCity("ALL");
                  }}
                  className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredMatches.map((match, index) => (
                  <article
                    key={match.founder.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-400">
                              #{index + 1}
                            </span>
                            <h2 className="text-base font-semibold text-slate-900">
                              {match.founder.name}
                            </h2>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-600">
                            {match.founder.role || "Founder"} ·{" "}
                            <span className="font-medium text-slate-800">
                              {match.startup.name}
                            </span>
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${scoreBadgeStyle(
                            match.score
                          )}`}
                        >
                          Score {match.score}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {match.startup.sector && (
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
                            {match.startup.sector}
                          </span>
                        )}
                        {match.startup.city && (
                          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-700">
                            {match.startup.city}
                          </span>
                        )}
                        {match.startup.stage && (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                            {match.startup.stage}
                          </span>
                        )}
                      </div>

                      <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700">
                        <span className="font-semibold text-slate-900">
                          Why relevant:{" "}
                        </span>
                        {match.reason}
                      </p>

                      {match.overlaps.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {match.overlaps.map((overlap, overlapIdx) => (
                            <span
                              key={`${overlap.kind}-${overlap.label}-${overlapIdx}`}
                              className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 ring-1 ring-emerald-200/70"
                            >
                              +{overlap.points} {overlap.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <Link
                        href={`/founders/${match.founder.id}`}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                      >
                        View Profile →
                      </Link>
                      <Link
                        href={`/outreach/${match.founder.id}`}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
                      >
                        Draft Email →
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
