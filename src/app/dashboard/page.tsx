"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Clock,
  FileText,
  History,
  Mail,
  PlayCircle,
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
  OUTREACH_STATUSES,
  summarizeOutreachByStatus,
} from "@/lib/outreach-helpers";
import type { OutreachStatus, UserProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

interface HistoryItem {
  id: string;
  from_status: string | null;
  to_status: string;
  changed_at: string;
}

interface OutreachSummaryRow {
  id: string;
  founder_id: string;
  status: OutreachStatus;
  updated_at: string;
  history?: HistoryItem[];
  founders?: {
    name: string;
    startups?: { name: string } | null;
  } | null;
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [matches, setMatches] = useState<FounderMatch[]>([]);
  const [outreach, setOutreach] = useState<OutreachSummaryRow[]>([]);
  const [shortlistCount, setShortlistCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    const [peopleRes, outreachRes, shortlistRes] = await Promise.all([
      fetch("/api/people"),
      fetch("/api/outreach"),
      fetch("/api/shortlist"),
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
    const shortlistJson = shortlistRes.ok
      ? ((await shortlistRes.json()) as { founderIds?: string[] })
      : { founderIds: [] };
    return {
      profile: peopleJson.profile ?? null,
      matches: peopleJson.matches ?? [],
      outreach: outreachJson.outreach ?? [],
      shortlistCount: (shortlistJson.founderIds ?? []).length,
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
      setShortlistCount(data.shortlistCount);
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
        setShortlistCount(data.shortlistCount);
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

  const replyRate = useMemo(() => {
    const denom =
      statusCounts.sent +
      statusCounts.replied +
      statusCounts.no_reply +
      statusCounts.meeting;
    if (denom === 0) return 0;
    return Math.round(
      ((statusCounts.replied + statusCounts.meeting) / denom) * 100
    );
  }, [statusCounts]);

  const overdueFollowUps = useMemo(
    () => outreach.filter((row) => needsFollowUp(row.status, row.updated_at)),
    [outreach]
  );

  const recentActivity = useMemo(() => {
    const events: Array<{
      id: string;
      founderName: string;
      label: string;
      changedAt: string;
    }> = [];
    for (const row of outreach) {
      const name = row.founders?.name ?? "Founder";
      for (const h of row.history ?? []) {
        events.push({
          id: h.id,
          founderName: name,
          label: h.from_status
            ? `${h.from_status.replace("_", " ")} → ${h.to_status.replace("_", " ")}`
            : `Started as ${h.to_status.replace("_", " ")}`,
          changedAt: h.changed_at,
        });
      }
    }
    return events
      .sort((a, b) => Date.parse(b.changedAt) - Date.parse(a.changedAt))
      .slice(0, 5);
  }, [outreach]);

  const checklist = useMemo(() => {
    const hasProfile = Boolean(profile);
    const hasMatchAction = shortlistCount > 0 || outreach.length > 0;
    const hasDraft = outreach.length > 0;
    const hasSent =
      statusCounts.sent +
        statusCounts.replied +
        statusCounts.no_reply +
        statusCounts.meeting >
      0;
    const hasTracked =
      statusCounts.replied + statusCounts.no_reply + statusCounts.meeting > 0 ||
      outreach.some((o) => (o.history?.length ?? 0) > 1);

    return [
      { label: "Add background", done: hasProfile, href: "/start" },
      { label: "View a match", done: hasMatchAction, href: "/people" },
      {
        label: "Write an email",
        done: hasDraft,
        href: matches[0] ? `/email/${matches[0].founder.id}` : "/people",
      },
      { label: "Send it", done: hasSent, href: "/email" },
      { label: "Track it", done: hasTracked, href: "/tracker" },
    ];
  }, [profile, shortlistCount, outreach, statusCounts, matches]);

  const topThree = useMemo(() => matches.slice(0, 3), [matches]);

  return (
    <AppShell activeNav="dashboard">
      <div className="space-y-6">
        <section className="animate-fade-up flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="mono">Workspace Overview</Badge>
            <h1 className="font-display mt-2.5 text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
              {profile?.name ? (
                <>
                  Welcome back,{" "}
                  <em className="font-normal italic text-[var(--primary)]">
                    {profile.name.split(" ")[0]}
                  </em>
                </>
              ) : (
                <>
                  Your outreach{" "}
                  <em className="font-normal italic text-[var(--primary)]">
                    command center
                  </em>
                </>
              )}
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Real-time matches, outreach metrics, and your next recommended
              step.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                window.dispatchEvent(new CustomEvent("fr-replay-tour"))
              }
            >
              <PlayCircle className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              Take a tour
            </Button>
            {profile && (
              <Link
                href="/people"
                className={cn(buttonVariants({ variant: "primary", size: "sm" }))}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Browse All Matches
              </Link>
            )}
          </div>
        </section>

        {isLoading && (
          <div className="space-y-4" aria-busy="true">
            <Skeleton className="h-24 rounded-2xl" />
            <div className="grid gap-4 sm:grid-cols-5">
              {[1, 2, 3, 4, 5].map((n) => (
                <Skeleton key={n} className="h-24 rounded-2xl" />
              ))}
            </div>
            <Skeleton className="h-48 rounded-2xl" />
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

            {/* 5 KPI Cards */}
            <section
              aria-label="Outreach KPIs"
              className="animate-fade-up-delay-1 grid grid-cols-2 gap-3 sm:grid-cols-5"
            >
              {[
                { label: "Total Outreach", value: String(outreach.length) },
                { label: "Sent", value: String(statusCounts.sent) },
                { label: "Replies", value: String(statusCounts.replied) },
                { label: "Reply Rate", value: `${replyRate}%` },
                { label: "Meetings", value: String(statusCounts.meeting) },
              ].map((kpi) => (
                <Card key={kpi.label} className="p-4">
                  <p className="font-mono text-[10px] tracking-wider text-[var(--muted)] uppercase">
                    {kpi.label}
                  </p>
                  <p className="font-display mt-1 text-2xl font-semibold text-[var(--ink)]">
                    {kpi.value}
                  </p>
                </Card>
              ))}
            </section>

            {/* Primary Action + Getting Started Checklist + Completeness */}
            <div className="animate-fade-up-delay-1 grid gap-4 lg:grid-cols-3">
              <Card className="border-[var(--primary)]/35">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold tracking-wider text-[var(--primary)] uppercase">
                    Next Suggested Action
                  </span>
                  <Sparkles
                    className="h-4 w-4 text-[var(--primary)]"
                    aria-hidden="true"
                  />
                </div>
                {overdueFollowUps[0] ? (
                  <>
                    <p className="mt-2.5 text-sm font-semibold text-[var(--ink)]">
                      Follow up with{" "}
                      {overdueFollowUps[0].founders?.name ?? "founder"}
                    </p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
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
                    <p className="mt-2.5 text-sm font-semibold text-[var(--ink)]">
                      Reach out to {topThree[0].founder.name} (
                      {topThree[0].startup.name})
                    </p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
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
                  <Link
                    href="/explore"
                    className={cn(
                      buttonVariants({ variant: "primary", size: "sm" }),
                      "mt-4"
                    )}
                  >
                    Explore Startups
                  </Link>
                )}
              </Card>

              {/* Getting Started Checklist */}
              <Card>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold tracking-wider text-[var(--muted)] uppercase">
                    Getting Started
                  </span>
                  <Badge variant="mono">
                    {checklist.filter((c) => c.done).length}/
                    {checklist.length}
                  </Badge>
                </div>
                <ul className="mt-3 space-y-2">
                  {checklist.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="flex items-center justify-between rounded-lg px-2 py-1 text-xs transition hover:bg-[var(--surface-subtle)]"
                      >
                        <span
                          className={cn(
                            "inline-flex items-center gap-2",
                            item.done
                              ? "text-[var(--muted)] line-through"
                              : "font-medium text-[var(--ink)]"
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-4 w-4 items-center justify-center rounded-full border",
                              item.done
                                ? "border-[var(--success)] bg-[var(--success)] text-white"
                                : "border-[var(--border-strong)]"
                            )}
                          >
                            {item.done && (
                              <Check className="h-2.5 w-2.5" aria-hidden="true" />
                            )}
                          </span>
                          {item.label}
                        </span>
                        <ArrowRight
                          className="h-3 w-3 text-[var(--muted)]"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>

              {/* Profile Completeness & Pipeline */}
              <Card>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold tracking-wider text-[var(--muted)] uppercase">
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
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-3">
                  {OUTREACH_STATUSES.map((s) => (
                    <Badge key={s.value} variant="mono">
                      {s.label}: {statusCounts[s.value]}
                    </Badge>
                  ))}
                </div>
              </Card>
            </div>

            {/* Top 3 Matches & Recent Activity */}
            <div className="animate-fade-up-delay-2 grid gap-6 lg:grid-cols-12">
              <section className="space-y-3 lg:col-span-8">
                <div className="flex items-center justify-between">
                  <h2 className="font-mono text-xs font-semibold tracking-wider text-[var(--muted)] uppercase">
                    Top 3 Recommended Founders
                  </h2>
                  <Link
                    href="/people"
                    className="text-xs font-medium text-[var(--primary)] hover:underline"
                  >
                    View all →
                  </Link>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  {topThree.map((match) => (
                    <Card
                      key={match.founder.id}
                      interactive
                      className="flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-[var(--ink)]">
                              {match.founder.name}
                            </h3>
                            <p className="text-xs text-[var(--muted)]">
                              {match.startup.name}
                            </p>
                          </div>
                          <ScoreRing score={match.score} max={10} size={44} />
                        </div>
                        <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
                          {match.reason}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center gap-2 border-t border-[var(--border)] pt-3">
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
                          Email
                        </Link>
                      </div>
                    </Card>
                  ))}
                </div>
              </section>

              <section className="space-y-3 lg:col-span-4">
                <h2 className="font-mono text-xs font-semibold tracking-wider text-[var(--muted)] uppercase">
                  Recent Activity
                </h2>
                <Card>
                  {recentActivity.length === 0 ? (
                    <p className="text-xs text-[var(--muted)]">
                      No outreach activity yet. Draft your first email to see
                      timeline updates here.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {recentActivity.map((ev) => (
                        <li
                          key={ev.id}
                          className="flex items-start gap-2.5 border-b border-[var(--border)] pb-2.5 last:border-b-0 last:pb-0"
                        >
                          <History
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--primary)]"
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[var(--ink)]">
                              {ev.founderName}
                            </p>
                            <p className="text-[11px] capitalize text-[var(--muted)]">
                              {ev.label}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </section>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
