"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Clock,
  FileText,
  ListChecks,
  Mail,
  Sparkles,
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
import {
  needsFollowUp,
  summarizeOutreachByStatus,
} from "@/lib/outreach-helpers";
import type { OutreachStatus, UserProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

interface OutreachSummaryRow {
  id: string;
  founder_id: string;
  status: OutreachStatus;
  updated_at: string;
  founders?: {
    name: string;
    startups?: { name: string } | null;
  } | null;
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [matches, setMatches] = useState<FounderMatch[]>([]);
  const [outreach, setOutreach] = useState<OutreachSummaryRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    const [peopleRes, outreachRes] = await Promise.all([
      fetch("/api/people"),
      fetch("/api/outreach"),
    ]);
    const peopleJson = (await peopleRes.json()) as {
      profile?: UserProfile | null;
      matches?: FounderMatch[];
      error?: string;
    };
    if (!peopleRes.ok) {
      throw new Error(peopleJson.error ?? "Failed to load dashboard.");
    }
    const outreachJson = outreachRes.ok
      ? ((await outreachRes.json()) as { outreach?: OutreachSummaryRow[] })
      : { outreach: [] };
    return {
      profile: peopleJson.profile ?? null,
      matches: peopleJson.matches ?? [],
      outreach: outreachJson.outreach ?? [],
    };
  }, []);

  const handleRetry = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchDashboard();
      setProfile(data.profile);
      setMatches(data.matches);
      setOutreach(data.outreach);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not load dashboard."
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchDashboard]);

  useEffect(() => {
    let cancelled = false;
    fetchDashboard()
      .then((data) => {
        if (cancelled) return;
        setProfile(data.profile);
        setMatches(data.matches);
        setOutreach(data.outreach);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Could not load dashboard."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchDashboard]);

  const completeness = useMemo(() => {
    if (!profile) return 0;
    let score = 0;
    if (profile.name?.trim()) score += 1;
    if (profile.city?.trim()) score += 1;
    if ((profile.education?.length ?? 0) > 0) score += 1;
    if ((profile.companies?.length ?? 0) > 0) score += 1;
    if ((profile.skills?.length ?? 0) > 0) score += 1;
    if ((profile.interests?.length ?? 0) > 0) score += 1;
    return Math.round((score / 6) * 100);
  }, [profile]);

  const statusCounts = useMemo(
    () => summarizeOutreachByStatus(outreach),
    [outreach]
  );

  const overdueFollowUps = useMemo(
    () =>
      outreach.filter((row) => needsFollowUp(row.status, row.updated_at)),
    [outreach]
  );

  const topThree = useMemo(() => matches.slice(0, 3), [matches]);

  return (
    <AppShell activeNav="dashboard" showSearch={false}>
      <div className="space-y-6">
        <section className="animate-fade-up flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="mono">Workspace Overview</Badge>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--ds-text)] sm:text-3xl">
              {profile?.name
                ? `Welcome back, ${profile.name.split(" ")[0]}`
                : "Your Cold Outreach Command Center"}
            </h1>
            <p className="mt-1 text-sm text-[var(--ds-text-muted)]">
              Real-time matches, outreach metrics, and your next recommended
              step.
            </p>
          </div>
          {profile && (
            <Link
              href="/people"
              className={cn(buttonVariants({ variant: "primary", size: "sm" }))}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Browse All Matches
            </Link>
          )}
        </section>

        {isLoading && (
          <div className="space-y-4" aria-busy="true">
            <Skeleton className="h-24 rounded-2xl" />
            <div className="grid gap-4 sm:grid-cols-3">
              <Skeleton className="h-32 rounded-2xl" />
              <Skeleton className="h-32 rounded-2xl" />
              <Skeleton className="h-32 rounded-2xl" />
            </div>
          </div>
        )}

        {!isLoading && errorMessage && (
          <div className="space-y-3">
            <ToastBanner
              variant="error"
              title="Could not load dashboard"
              description={errorMessage}
            />
            <Button variant="secondary" size="sm" onClick={handleRetry}>
              Retry
            </Button>
          </div>
        )}

        {!isLoading && !errorMessage && !profile && (
          <EmptyState
            icon={FileText}
            title="Start by adding your background"
            description="Upload your CV PDF or fill in your education, past companies, and skills so we can rank Indian startup founders for you."
            actionLabel="Go to Step 1: Add Background"
            actionHref="/start"
          />
        )}

        {!isLoading && !errorMessage && profile && (
          <>
            <StepProgress
              currentStep={
                outreach.length > 0 ? 5 : matches.length > 0 ? 2 : 1
              }
            />

            {/* Profile Completeness, Outreach Summary & Next Suggested Action */}
            <div className="animate-fade-up-delay-1 grid gap-4 lg:grid-cols-3">
              <Card>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
                    Profile Completeness
                  </span>
                  <Badge variant={completeness === 100 ? "success" : "accent"}>
                    {completeness}%
                  </Badge>
                </div>
                <div className="mt-3">
                  <ScoreBar
                    score={completeness}
                    max={100}
                    label="Background fields"
                  />
                </div>
                <Link
                  href="/start"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:underline"
                >
                  {completeness < 100
                    ? "Complete missing details"
                    : "Edit saved background"}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
                    Outreach Summary
                  </span>
                  <ListChecks
                    className="h-4 w-4 text-cyan-400"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] p-2">
                    <p className="font-mono text-lg font-bold text-[var(--ds-text)]">
                      {outreach.length}
                    </p>
                    <p className="text-[11px] text-[var(--ds-text-subtle)]">
                      Total
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] p-2">
                    <p className="font-mono text-lg font-bold text-cyan-400">
                      {statusCounts.sent}
                    </p>
                    <p className="text-[11px] text-[var(--ds-text-subtle)]">
                      Sent
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] p-2">
                    <p className="font-mono text-lg font-bold text-emerald-400">
                      {statusCounts.replied + statusCounts.meeting}
                    </p>
                    <p className="text-[11px] text-[var(--ds-text-subtle)]">
                      Replies
                    </p>
                  </div>
                </div>
                <Link
                  href="/tracker"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:underline"
                >
                  Open Outreach Tracker
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Card>

              <Card className="border-violet-500/35">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold tracking-wider text-violet-300 uppercase">
                    Next Suggested Action
                  </span>
                  <Sparkles
                    className="h-4 w-4 text-violet-400"
                    aria-hidden="true"
                  />
                </div>
                {overdueFollowUps[0] ? (
                  <>
                    <p className="mt-2.5 text-sm font-medium text-[var(--ds-text)]">
                      Follow up with{" "}
                      {overdueFollowUps[0].founders?.name ?? "founder"}
                    </p>
                    <p className="mt-1 text-xs text-[var(--ds-text-muted)]">
                      Sent over 5 days ago with no reply yet.
                    </p>
                    <Link
                      href={`/email/${overdueFollowUps[0].founder_id}?followup=1`}
                      className={cn(
                        buttonVariants({ variant: "primary", size: "sm" }),
                        "mt-4"
                      )}
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      Write Follow-Up
                    </Link>
                  </>
                ) : topThree[0] ? (
                  <>
                    <p className="mt-2.5 text-sm font-medium text-[var(--ds-text)]">
                      Reach out to {topThree[0].founder.name} (
                      {topThree[0].startup.name})
                    </p>
                    <p className="mt-1 text-xs text-[var(--ds-text-muted)]">
                      {topThree[0].reason}
                    </p>
                    <Link
                      href={`/email/${topThree[0].founder.id}`}
                      className={cn(
                        buttonVariants({ variant: "primary", size: "sm" }),
                        "mt-4"
                      )}
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      Write Email
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="mt-2.5 text-sm font-medium text-[var(--ds-text)]">
                      Explore startups
                    </p>
                    <p className="mt-1 text-xs text-[var(--ds-text-muted)]">
                      Browse the startup directory to find founders in your
                      target sectors.
                    </p>
                    <Link
                      href="/explore"
                      className={cn(
                        buttonVariants({ variant: "primary", size: "sm" }),
                        "mt-4"
                      )}
                    >
                      Explore Startups
                    </Link>
                  </>
                )}
              </Card>
            </div>

            {/* Top 3 Recommended Founders */}
            <section className="animate-fade-up-delay-2 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-mono text-xs font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
                  Top 3 Recommended Founders
                </h2>
                <Link
                  href="/people"
                  className="text-xs font-medium text-cyan-400 hover:underline"
                >
                  View all →
                </Link>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {topThree.map((match) => (
                  <Card
                    key={match.founder.id}
                    interactive
                    className="flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-semibold text-[var(--ds-text)]">
                            {match.founder.name}
                          </h3>
                          <p className="text-xs text-[var(--ds-text-muted)]">
                            {match.founder.role || "Founder"} ·{" "}
                            {match.startup.name}
                          </p>
                        </div>
                        <ScoreRing score={match.score} max={10} size={46} />
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-[var(--ds-text-muted)]">
                        {match.reason}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-[var(--ds-border)] pt-3">
                      <Link
                        href={`/people/${match.founder.id}`}
                        className={cn(
                          buttonVariants({ variant: "secondary", size: "sm" }),
                          "flex-1"
                        )}
                      >
                        Profile
                      </Link>
                      <Link
                        href={`/email/${match.founder.id}`}
                        className={cn(
                          buttonVariants({ variant: "primary", size: "sm" }),
                          "flex-1"
                        )}
                      >
                        Write email
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
