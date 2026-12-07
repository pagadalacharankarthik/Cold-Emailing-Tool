"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Mail,
  SlidersHorizontal,
  UserCheck,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StepProgress } from "@/components/StepProgress";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CommandSearchInput } from "@/components/ui/command-search";
import { EmptyState } from "@/components/ui/empty-state";
import { ScoreRing } from "@/components/ui/score-indicator";
import { Skeleton } from "@/components/ui/skeleton";
import { ToastBanner } from "@/components/ui/toast";
import type { FounderMatch } from "@/lib/match";
import type { UserProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

interface PeopleResponse {
  profile: UserProfile | null;
  matches: FounderMatch[];
  sectors: string[];
  cities: string[];
  error?: string;
}

const OVERLAP_PREFIX: Record<string, string> = {
  college: "College",
  company: "Company",
  interest: "Interest",
  city: "City",
};

const PAGE_SIZE = 10;

export default function PeoplePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [matches, setMatches] = useState<FounderMatch[]>([]);
  const [sectors, setSectors] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [shortlistedIds, setShortlistedIds] = useState<Set<string>>(new Set());

  const [search, setSearch] = useState("");
  const [selectedSector, setSelectedSector] = useState("ALL");
  const [selectedStage, setSelectedStage] = useState("ALL");
  const [selectedCity, setSelectedCity] = useState("ALL");
  const [minScore, setMinScore] = useState(0);
  const [shortlistOnly, setShortlistOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"score" | "name">("score");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shortlistPendingId, setShortlistPendingId] = useState<string | null>(
    null
  );

  const fetchAll = useCallback(async () => {
    const [peopleRes, shortlistRes] = await Promise.all([
      fetch("/api/people"),
      fetch("/api/shortlist"),
    ]);
    const peopleJson = (await peopleRes.json()) as PeopleResponse;
    if (!peopleRes.ok) {
      throw new Error(peopleJson.error ?? "Failed to load ranked founders.");
    }
    let shortlistSet = new Set<string>();
    if (shortlistRes.ok) {
      const shortlistJson = (await shortlistRes.json()) as {
        founderIds?: string[];
      };
      shortlistSet = new Set(shortlistJson.founderIds ?? []);
    }
    return { peopleJson, shortlistSet };
  }, []);

  const handleRetry = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const { peopleJson, shortlistSet } = await fetchAll();
      setProfile(peopleJson.profile ?? null);
      setMatches(peopleJson.matches ?? []);
      setSectors(peopleJson.sectors ?? []);
      setCities(peopleJson.cities ?? []);
      setShortlistedIds(shortlistSet);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Network error while loading founders."
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchAll]);

  useEffect(() => {
    let cancelled = false;
    fetchAll()
      .then(({ peopleJson, shortlistSet }) => {
        if (cancelled) return;
        setProfile(peopleJson.profile ?? null);
        setMatches(peopleJson.matches ?? []);
        setSectors(peopleJson.sectors ?? []);
        setCities(peopleJson.cities ?? []);
        setShortlistedIds(shortlistSet);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Network error while loading founders."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchAll]);

  const stages = useMemo(() => {
    return Array.from(
      new Set(
        matches
          .map((m) => m.startup.stage)
          .filter((value) => Boolean(value && value.trim().length > 0))
      )
    ).sort();
  }, [matches]);

  const filteredMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = matches.filter((m) => {
      if (selectedSector !== "ALL" && m.startup.sector !== selectedSector) {
        return false;
      }
      if (selectedStage !== "ALL" && m.startup.stage !== selectedStage) {
        return false;
      }
      if (selectedCity !== "ALL" && m.startup.city !== selectedCity) {
        return false;
      }
      if (m.score < minScore) {
        return false;
      }
      if (shortlistOnly && !shortlistedIds.has(m.founder.id)) {
        return false;
      }
      if (!q) return true;
      return (
        m.founder.name.toLowerCase().includes(q) ||
        m.founder.role.toLowerCase().includes(q) ||
        m.startup.name.toLowerCase().includes(q) ||
        m.startup.sector.toLowerCase().includes(q) ||
        m.startup.city.toLowerCase().includes(q) ||
        m.reason.toLowerCase().includes(q)
      );
    });

    if (sortBy === "name") {
      return [...list].sort((a, b) =>
        a.founder.name.localeCompare(b.founder.name)
      );
    }
    return list;
  }, [
    matches,
    search,
    selectedSector,
    selectedStage,
    selectedCity,
    minScore,
    shortlistOnly,
    shortlistedIds,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredMatches.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedMatches = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredMatches.slice(start, start + PAGE_SIZE);
  }, [filteredMatches, safePage]);

  async function toggleShortlist(founderId: string) {
    const wasShortlisted = shortlistedIds.has(founderId);
    // Optimistic instant UI update
    setShortlistedIds((prev) => {
      const next = new Set(prev);
      if (wasShortlisted) next.delete(founderId);
      else next.add(founderId);
      return next;
    });
    setShortlistPendingId(founderId);

    try {
      const res = await fetch(
        wasShortlisted
          ? `/api/shortlist?founder_id=${encodeURIComponent(founderId)}`
          : "/api/shortlist",
        {
          method: wasShortlisted ? "DELETE" : "POST",
          headers: wasShortlisted
            ? undefined
            : { "Content-Type": "application/json" },
          body: wasShortlisted
            ? undefined
            : JSON.stringify({ founder_id: founderId }),
        }
      );
      if (!res.ok) {
        // Revert on error
        setShortlistedIds((prev) => {
          const next = new Set(prev);
          if (wasShortlisted) next.add(founderId);
          else next.delete(founderId);
          return next;
        });
      }
    } catch {
      setShortlistedIds((prev) => {
        const next = new Set(prev);
        if (wasShortlisted) next.add(founderId);
        else next.delete(founderId);
        return next;
      });
    } finally {
      setShortlistPendingId(null);
    }
  }

  function resetFilters() {
    setSearch("");
    setSelectedSector("ALL");
    setSelectedStage("ALL");
    setSelectedCity("ALL");
    setMinScore(0);
    setShortlistOnly(false);
    setPage(1);
  }

  return (
    <AppShell
      activeNav="people"
      searchValue={search}
      onSearchChange={(val) => {
        setSearch(val);
        setPage(1);
      }}
    >
      <div className="space-y-6">
        <StepProgress currentStep={2} />

        <div
          data-tour="people-header"
          className="animate-fade-up flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <Badge variant="mono">Step 2 of 5 · Find People</Badge>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--ds-text)]">
              Founders Ranked for You
            </h1>
            <p className="mt-1 text-sm text-[var(--ds-text-muted)]">
              Ranked deterministically by shared colleges (+3), past companies
              (+3), interests/skills (+2), and city (+1).
            </p>
          </div>
          <Link
            href="/start"
            className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}
          >
            Edit Background
          </Link>
        </div>

        {isLoading && (
          <div className="space-y-4" aria-busy="true">
            <Skeleton className="h-24 rounded-2xl" />
            {[1, 2, 3, 4].map((n) => (
              <Skeleton key={n} className="h-40 rounded-2xl" />
            ))}
          </div>
        )}

        {!isLoading && errorMessage && (
          <div className="space-y-3">
            <ToastBanner
              variant="error"
              title="Could not load founders"
              description={errorMessage}
            />
            <Button variant="secondary" size="sm" onClick={handleRetry}>
              Retry
            </Button>
          </div>
        )}

        {!isLoading && !errorMessage && !profile && (
          <EmptyState
            icon={UserCheck}
            title="Add your background first"
            description="We need your education, past companies, skills, or interests to rank Indian startup founders for you."
            actionLabel="Go to Step 1: Add Background"
            actionHref="/start"
          />
        )}

        {!isLoading && !errorMessage && profile && (
          <>
            {/* Search & Filters */}
            <Card className="animate-fade-up-delay-1 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-[240px] flex-1">
                  <CommandSearchInput
                    id="people-search"
                    value={search}
                    onValueChange={(val) => {
                      setSearch(val);
                      setPage(1);
                    }}
                    placeholder="Search founder, startup, role, or overlap..."
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShortlistOnly((prev) => !prev);
                      setPage(1);
                    }}
                    className={cn(
                      "inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]",
                      shortlistOnly
                        ? "border-[var(--primary)]/45 bg-[var(--primary)]/12 text-[var(--ds-text)]"
                        : "border-[var(--ds-border)] bg-[var(--ds-surface-1)] text-[var(--ds-text-muted)] hover:text-[var(--ds-text)]"
                    )}
                  >
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                    Shortlisted ({shortlistedIds.size})
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label
                    htmlFor="sector-filter"
                    className="mb-1 block font-mono text-[10px] tracking-wider text-[var(--ds-text-subtle)] uppercase"
                  >
                    Sector
                  </label>
                  <select
                    id="sector-filter"
                    value={selectedSector}
                    onChange={(e) => {
                      setSelectedSector(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-2.5 text-xs text-[var(--ds-text)] focus:border-[var(--ds-border-glow)] focus:outline-none"
                  >
                    <option value="ALL" className="bg-[#121420]">
                      All Sectors
                    </option>
                    {sectors.map((s) => (
                      <option key={s} value={s} className="bg-[#121420]">
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="stage-filter"
                    className="mb-1 block font-mono text-[10px] tracking-wider text-[var(--ds-text-subtle)] uppercase"
                  >
                    Stage
                  </label>
                  <select
                    id="stage-filter"
                    value={selectedStage}
                    onChange={(e) => {
                      setSelectedStage(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-2.5 text-xs text-[var(--ds-text)] focus:border-[var(--ds-border-glow)] focus:outline-none"
                  >
                    <option value="ALL" className="bg-[#121420]">
                      All Stages
                    </option>
                    {stages.map((s) => (
                      <option key={s} value={s} className="bg-[#121420]">
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="city-filter"
                    className="mb-1 block font-mono text-[10px] tracking-wider text-[var(--ds-text-subtle)] uppercase"
                  >
                    City
                  </label>
                  <select
                    id="city-filter"
                    value={selectedCity}
                    onChange={(e) => {
                      setSelectedCity(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-2.5 text-xs text-[var(--ds-text)] focus:border-[var(--ds-border-glow)] focus:outline-none"
                  >
                    <option value="ALL" className="bg-[#121420]">
                      All Cities
                    </option>
                    {cities.map((c) => (
                      <option key={c} value={c} className="bg-[#121420]">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="score-filter"
                    className="mb-1 block font-mono text-[10px] tracking-wider text-[var(--ds-text-subtle)] uppercase"
                  >
                    Min Score
                  </label>
                  <select
                    id="score-filter"
                    value={String(minScore)}
                    onChange={(e) => {
                      setMinScore(Number(e.target.value));
                      setPage(1);
                    }}
                    className="h-9 w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-2.5 text-xs text-[var(--ds-text)] focus:border-[var(--ds-border-glow)] focus:outline-none"
                  >
                    <option value="0" className="bg-[#121420]">
                      Any Score (0+)
                    </option>
                    <option value="1" className="bg-[#121420]">
                      1+ Match
                    </option>
                    <option value="3" className="bg-[#121420]">
                      3+ Strong Match
                    </option>
                    <option value="6" className="bg-[#121420]">
                      6+ Top Match
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="sort-by"
                    className="mb-1 block font-mono text-[10px] tracking-wider text-[var(--ds-text-subtle)] uppercase"
                  >
                    Sort By
                  </label>
                  <select
                    id="sort-by"
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as "score" | "name")
                    }
                    className="h-9 w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-2.5 text-xs text-[var(--ds-text)] focus:border-[var(--ds-border-glow)] focus:outline-none"
                  >
                    <option value="score" className="bg-[#121420]">
                      Match Score (High → Low)
                    </option>
                    <option value="name" className="bg-[#121420]">
                      Founder Name (A → Z)
                    </option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ds-border)] pt-3 text-xs text-[var(--ds-text-subtle)]">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Showing {paginatedMatches.length} of {filteredMatches.length}{" "}
                  founders
                </span>
                {(search ||
                  selectedSector !== "ALL" ||
                  selectedStage !== "ALL" ||
                  selectedCity !== "ALL" ||
                  minScore > 0 ||
                  shortlistOnly) && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-medium text-[var(--primary)] hover:underline"
                  >
                    Reset all filters
                  </button>
                )}
              </div>
            </Card>

            {filteredMatches.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No founders match these filters"
                description="Try lowering the minimum score or clearing your sector, stage, or city filters."
                actionLabel="Reset Filters"
                onAction={resetFilters}
              />
            ) : (
              <div className="animate-fade-up-delay-2 space-y-4">
                {paginatedMatches.map((match) => {
                  const isSaved = shortlistedIds.has(match.founder.id);
                  return (
                    <Card key={match.founder.id} interactive>
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1 space-y-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-lg font-semibold tracking-tight text-[var(--ds-text)]">
                              {match.founder.name}
                            </h2>
                            <Badge variant="cyan">{match.startup.sector}</Badge>
                            <Badge variant="mono">{match.startup.stage}</Badge>
                            <Badge variant="default">{match.startup.city}</Badge>
                          </div>

                          <p className="text-sm text-[var(--ds-text-muted)]">
                            {match.founder.role || "Founder"} at{" "}
                            <span className="font-semibold text-[var(--ds-text)]">
                              {match.startup.name}
                            </span>
                          </p>

                          <p className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ds-text-muted)]">
                            {match.reason}
                          </p>

                          {match.overlaps.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {match.overlaps.map((o, idx) => (
                                <Badge
                                  key={`${o.kind}-${o.label}-${idx}`}
                                  variant="accent"
                                >
                                  {OVERLAP_PREFIX[o.kind] ?? o.kind}: {o.label}{" "}
                                  (+{o.points})
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-row items-center justify-between gap-4 sm:flex-col sm:items-end">
                          <ScoreRing score={match.score} max={10} />

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={shortlistPendingId === match.founder.id}
                              onClick={() => void toggleShortlist(match.founder.id)}
                              aria-label={
                                isSaved
                                  ? `Remove ${match.founder.name} from shortlist`
                                  : `Shortlist ${match.founder.name}`
                              }
                              className={cn(
                                "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]",
                                isSaved
                                  ? "border-[var(--primary)]/45 bg-[var(--primary)]/12 text-[var(--primary)]"
                                  : "border-[var(--ds-border)] bg-[var(--ds-surface-1)] text-[var(--ds-text-muted)] hover:text-[var(--ds-text)]"
                              )}
                            >
                              {isSaved ? (
                                <BookmarkCheck
                                  className="h-3.5 w-3.5 text-[var(--primary)]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Bookmark
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              )}
                              {isSaved ? "Saved" : "Shortlist"}
                            </button>

                            <Link
                              href={`/people/${match.founder.id}`}
                              className={cn(
                                buttonVariants({
                                  variant: "secondary",
                                  size: "sm",
                                })
                              )}
                            >
                              View profile
                            </Link>

                            <Link
                              href={`/email/${match.founder.id}`}
                              className={cn(
                                buttonVariants({
                                  variant: "primary",
                                  size: "sm",
                                })
                              )}
                            >
                              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                              Write email
                            </Link>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}

                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Previous
                    </Button>
                    <span className="font-mono text-xs text-[var(--ds-text-muted)]">
                      Page {safePage} of {totalPages}
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
