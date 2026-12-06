"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building2,
  ExternalLink,
  GraduationCap,
  Mail,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StepProgress } from "@/components/StepProgress";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ScoreBar, ScoreRing } from "@/components/ui/score-indicator";
import { Skeleton } from "@/components/ui/skeleton";
import { ToastBanner } from "@/components/ui/toast";
import type { FounderMatch } from "@/lib/match";
import type { Founder, Startup, UserProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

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
  const [isShortlisted, setIsShortlisted] = useState(false);
  const [shortlistPending, setShortlistPending] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchFounder = useCallback(async () => {
    const [detailRes, shortlistRes] = await Promise.all([
      fetch(`/api/people/${encodeURIComponent(founderId)}`),
      fetch("/api/shortlist"),
    ]);
    const json = (await detailRes.json()) as FounderDetailResponse;
    if (!detailRes.ok) {
      throw new Error(json.error ?? "Failed to load founder profile.");
    }
    let shortlisted = false;
    if (shortlistRes.ok) {
      const sJson = (await shortlistRes.json()) as { founderIds?: string[] };
      shortlisted = (sJson.founderIds ?? []).includes(founderId);
    }
    return { json, shortlisted };
  }, [founderId]);

  const handleRetry = useCallback(async () => {
    if (!founderId) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const { json, shortlisted } = await fetchFounder();
      setFounder(json.founder ?? null);
      setStartup(json.startup ?? null);
      setProfile(json.profile ?? null);
      setMatch(json.match ?? null);
      setIsShortlisted(shortlisted);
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
      .then(({ json, shortlisted }) => {
        if (cancelled) return;
        setFounder(json.founder ?? null);
        setStartup(json.startup ?? null);
        setProfile(json.profile ?? null);
        setMatch(json.match ?? null);
        setIsShortlisted(shortlisted);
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

  async function toggleShortlist() {
    if (!founder) return;
    const wasShortlisted = isShortlisted;
    setIsShortlisted(!wasShortlisted);
    setShortlistPending(true);
    try {
      const res = await fetch(
        wasShortlisted
          ? `/api/shortlist?founder_id=${encodeURIComponent(founder.id)}`
          : "/api/shortlist",
        {
          method: wasShortlisted ? "DELETE" : "POST",
          headers: wasShortlisted
            ? undefined
            : { "Content-Type": "application/json" },
          body: wasShortlisted
            ? undefined
            : JSON.stringify({ founder_id: founder.id }),
        }
      );
      if (!res.ok) {
        setIsShortlisted(wasShortlisted);
      }
    } catch {
      setIsShortlisted(wasShortlisted);
    } finally {
      setShortlistPending(false);
    }
  }

  return (
    <AppShell activeNav="people" showSearch={false}>
      <div className="mx-auto max-w-4xl space-y-6">
        <StepProgress currentStep={3} founderId={founder?.id} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/people"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ds-text-muted)] transition hover:text-[var(--ds-text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to People
          </Link>

          {founder && (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={shortlistPending}
                onClick={() => void toggleShortlist()}
              >
                {isShortlisted ? (
                  <BookmarkCheck
                    className="h-3.5 w-3.5 text-[var(--primary)]"
                    aria-hidden="true"
                  />
                ) : (
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {isShortlisted ? "Shortlisted" : "Shortlist"}
              </Button>
              <Link
                href={`/email/${founder.id}`}
                className={cn(buttonVariants({ variant: "primary", size: "sm" }))}
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                Write email
              </Link>
            </div>
          )}
        </div>

        {isLoading && (
          <div className="space-y-4" aria-busy="true">
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        )}

        {!isLoading && errorMessage && (
          <div className="space-y-3">
            <ToastBanner
              variant="error"
              title="Could not load founder profile"
              description={errorMessage}
            />
            <Button variant="secondary" size="sm" onClick={handleRetry}>
              Retry
            </Button>
          </div>
        )}

        {!isLoading && !errorMessage && (!founder || !startup) && (
          <EmptyState
            icon={Users}
            title="Founder not found"
            description="Select a founder from the ranked list to inspect their background and overlaps."
            actionLabel="Go to Step 2: Find People"
            actionHref="/people"
          />
        )}

        {!isLoading && !errorMessage && founder && startup && (
          <>
            {/* Founder Header & What You Have in Common */}
            <Card className="animate-fade-up">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--ds-border)] pb-5">
                <div>
                  <Badge variant="mono">Step 3 of 5 · Profile View</Badge>
                  <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--ds-text)]">
                    {founder.name}
                  </h1>
                  <p className="mt-0.5 text-sm text-[var(--ds-text-muted)]">
                    {founder.role || "Founder"} at{" "}
                    <span className="font-semibold text-[var(--ds-text)]">
                      {startup.name}
                    </span>
                  </p>
                </div>

                {match ? (
                  <ScoreRing score={match.score} max={10} />
                ) : (
                  <Link
                    href="/start"
                    className={cn(
                      buttonVariants({ variant: "secondary", size: "sm" })
                    )}
                  >
                    Add background in Step 1
                  </Link>
                )}
              </div>

              <div className="mt-5 space-y-3">
                <h2 className="font-mono text-[11px] font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
                  What you have in common
                </h2>
                {match ? (
                  <div className="space-y-3">
                    <ScoreBar
                      score={match.score}
                      max={10}
                      label="Match Strength"
                    />
                    <p className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-3.5 py-2.5 text-sm text-[var(--ds-text)]">
                      {match.reason}
                    </p>
                    {match.overlaps.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {match.overlaps.map((o, idx) => (
                          <Badge
                            key={`${o.kind}-${o.label}-${idx}`}
                            variant="success"
                            className="capitalize"
                          >
                            {o.kind}: {o.label} (+{o.points})
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--ds-text-subtle)]">
                        No direct college, company, skill/sector, or city
                        overlap for {profile?.name || "your profile"}.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--ds-text-subtle)]">
                    Save your profile in Step 1 to compute real overlaps.
                  </p>
                )}
              </div>
            </Card>

            {/* Founder Timeline & Startup Details */}
            <div className="animate-fade-up-delay-1 grid gap-6 md:grid-cols-2">
              <Card>
                <h2 className="text-base font-semibold text-[var(--ds-text)]">
                  Founder Timeline
                </h2>

                <ol className="mt-4 space-y-4 border-l border-[var(--ds-border-strong)] pl-4">
                  <li className="relative">
                    <span className="absolute -left-[22px] top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[var(--primary)]/20 ring-2 ring-[var(--ds-bg)]">
                      <GraduationCap
                        className="h-2.5 w-2.5 text-[var(--primary)]"
                        aria-hidden="true"
                      />
                    </span>
                    <p className="font-mono text-[10px] font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
                      Education
                    </p>
                    <p className="mt-1 text-sm text-[var(--ds-text)]">
                      {founder.education || "Not listed in public sources"}
                    </p>
                  </li>

                  <li className="relative">
                    <span className="absolute -left-[22px] top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[var(--accent)]/20 ring-2 ring-[var(--ds-bg)]">
                      <Briefcase
                        className="h-2.5 w-2.5 text-[var(--accent)]"
                        aria-hidden="true"
                      />
                    </span>
                    <p className="font-mono text-[10px] font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
                      Past Companies
                    </p>
                    {founder.past_companies?.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {founder.past_companies.map((c) => (
                          <Badge key={c} variant="default">
                            {c}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-[var(--ds-text-subtle)]">
                        Not listed in public sources
                      </p>
                    )}
                  </li>

                  <li className="relative">
                    <span className="absolute -left-[22px] top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500/30 ring-2 ring-[var(--ds-bg)]">
                      <Building2
                        className="h-2.5 w-2.5 text-emerald-300"
                        aria-hidden="true"
                      />
                    </span>
                    <p className="font-mono text-[10px] font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
                      Interests
                    </p>
                    {founder.interests?.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {founder.interests.map((interest) => (
                          <Badge key={interest} variant="accent">
                            {interest}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-[var(--ds-text-subtle)]">
                        Not listed
                      </p>
                    )}
                  </li>
                </ol>

                <div className="mt-5 flex flex-wrap gap-3 border-t border-[var(--ds-border)] pt-4 text-xs">
                  {founder.public_profile_url && (
                    <a
                      href={founder.public_profile_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--primary)] hover:underline"
                    >
                      Public Profile
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                  {founder.source_url && (
                    <a
                      href={founder.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--ds-text-muted)] hover:text-[var(--ds-text)] hover:underline"
                    >
                      Source Link
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </Card>

              <Card>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-[var(--ds-text)]">
                    About {startup.name}
                  </h2>
                  <div className="flex gap-1.5">
                    <Badge variant="cyan">{startup.sector}</Badge>
                    <Badge variant="mono">{startup.stage}</Badge>
                    <Badge variant="default">{startup.city}</Badge>
                  </div>
                </div>

                <dl className="mt-4 space-y-4 text-sm">
                  <div>
                    <dt className="font-mono text-[10px] font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
                      What It Does
                    </dt>
                    <dd className="mt-1 leading-relaxed text-[var(--ds-text-muted)]">
                      {startup.description || "Not listed"}
                    </dd>
                  </div>

                  <div>
                    <dt className="font-mono text-[10px] font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
                      Why It Is a Good Place to Work
                    </dt>
                    <dd className="mt-1 leading-relaxed text-[var(--ds-text-muted)]">
                      {startup.why_work_here || "Not listed"}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap gap-3 border-t border-[var(--ds-border)] pt-4 text-xs">
                  {startup.website && (
                    <a
                      href={startup.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--primary)] hover:underline"
                    >
                      Company Website
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                  {startup.source_url && (
                    <a
                      href={startup.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--ds-text-muted)] hover:text-[var(--ds-text)] hover:underline"
                    >
                      Startup Source
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </Card>
            </div>

            <div className="flex justify-end">
              <Link
                href={`/email/${founder.id}`}
                className={cn(
                  buttonVariants({ variant: "primary", size: "lg" })
                )}
              >
                Write email
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function FounderProfilePage() {
  return (
    <Suspense
      fallback={
        <AppShell activeNav="people" showSearch={false}>
          <div className="mx-auto max-w-4xl space-y-4" aria-busy="true">
            <Skeleton className="h-14 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
          </div>
        </AppShell>
      }
    >
      <FounderProfileContent />
    </Suspense>
  );
}
