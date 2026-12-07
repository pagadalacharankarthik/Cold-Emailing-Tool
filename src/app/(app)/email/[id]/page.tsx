"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Mail,
  UserCheck,
} from "lucide-react";
import { ProPlanContactModal } from "@/components/ContactSupportModal";
import { StepProgress } from "@/components/StepProgress";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ToastBanner } from "@/components/ui/toast";
import {
  analyzeDraftClaims,
  countWords,
  findSimilarDraftWarning,
  generateEmailVariants,
  type EmailDraft,
  type TemplateVariant,
} from "@/lib/email-template";
import type { FounderMatch } from "@/lib/match";
import type { Founder, OutreachRecord, Startup, UserProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

interface FounderEmailResponse {
  founder?: Founder;
  startup?: Startup;
  profile?: UserProfile | null;
  match?: FounderMatch | null;
  outreach?: OutreachRecord | null;
  draftsUsed?: number;
  draftLimit?: number;
  currentPlan?: "free" | "pro";
  otherDraftBodies?: string[];
  error?: string;
}

function emailStatusBadgeVariant(
  status: string | undefined
): "success" | "warning" | "default" {
  if (status === "verified") return "success";
  if (status === "risky") return "warning";
  return "default";
}

function EmailReviewContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const founderId = params?.id ?? "";
  const isFollowUpMode = searchParams.get("followup") === "1";

  const [founder, setFounder] = useState<Founder | null>(null);
  const [startup, setStartup] = useState<Startup | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [match, setMatch] = useState<FounderMatch | null>(null);
  const [savedOutreach, setSavedOutreach] = useState<OutreachRecord | null>(null);
  const [otherDraftBodies, setOtherDraftBodies] = useState<string[]>([]);

  const [selectedVariant, setSelectedVariant] =
    useState<TemplateVariant>("overlap-led");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [copied, setCopied] = useState(false);
  const [autoSaveState, setAutoSaveState] = useState<
    "idle" | "saving" | "saved"
  >("idle");
  const [askDidSend, setAskDidSend] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [joiningWaitlist, setJoiningWaitlist] = useState(false);
  const [waitlistJoined, setWaitlistJoined] = useState(false);
  const [proModalOpen, setProModalOpen] = useState(false);

  const readyForAutoSaveRef = useRef(false);

  const fetchDetail = useCallback(async () => {
    const detailRes = await fetch(`/api/people/${encodeURIComponent(founderId)}`);
    const json = (await detailRes.json()) as FounderEmailResponse;
    if (!detailRes.ok) {
      throw new Error(json.error ?? "Failed to load email composer.");
    }
    return json;
  }, [founderId]);

  useEffect(() => {
    if (!founderId) return;
    let cancelled = false;

    fetchDetail()
      .then((json) => {
        if (cancelled) return;

        const loadedFounder = json.founder ?? null;
        const loadedStartup = json.startup ?? null;
        const loadedProfile = json.profile ?? null;
        const loadedMatch = json.match ?? null;
        const loadedOutreach = json.outreach ?? null;

        setFounder(loadedFounder);
        setStartup(loadedStartup);
        setProfile(loadedProfile);
        setMatch(loadedMatch);
        setSavedOutreach(loadedOutreach);
        setOtherDraftBodies(json.otherDraftBodies ?? []);

        const used = json.draftsUsed ?? 0;
        const limit = json.draftLimit ?? 5;
        const isFreePlanLimit =
          !loadedOutreach && json.currentPlan !== "pro" && used >= limit;
        if (isFreePlanLimit) {
          setLimitReached(true);
        }

        if (isFollowUpMode && loadedFounder && loadedStartup) {
          const firstName =
            loadedFounder.name.trim().split(/\s+/)[0] || "there";
          const baseSubject = loadedOutreach?.subject
            ? loadedOutreach.subject.replace(/^Re:\s*/i, "")
            : `${loadedStartup.name} — quick follow-up`;
          setSubject(`Re: ${baseSubject}`);
          setBody(
            `Hi ${firstName},\n\nWanted to briefly bump my earlier note on ${loadedStartup.name} in case it got buried.\n\nHappy to share a short summary of my work or jump on a quick 10-minute call if helpful.\n\nBest,\n${loadedProfile?.name || ""}`.trim()
          );
        } else if (loadedOutreach) {
          setSubject(loadedOutreach.subject);
          setBody(loadedOutreach.body);
        } else if (loadedMatch && loadedProfile) {
          const drafts = generateEmailVariants(loadedMatch, loadedProfile);
          if (drafts[0]) {
            setSelectedVariant(drafts[0].variant);
            setSubject(drafts[0].subject);
            setBody(drafts[0].body);
          }
        }
        window.setTimeout(() => {
          readyForAutoSaveRef.current = true;
        }, 150);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Network error while loading email composer."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchDetail, founderId, isFollowUpMode]);

  // Auto-save draft when subject or body changes
  useEffect(() => {
    if (!readyForAutoSaveRef.current || !founder || !subject.trim() || !body.trim()) {
      return;
    }

    const timer = window.setTimeout(async () => {
      setAutoSaveState("saving");
      try {
        const res = await fetch("/api/outreach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            founder_id: founder.id,
            subject: subject.trim(),
            body: body.trim(),
            status: savedOutreach?.status ?? "draft",
          }),
        });
        if (res.ok) {
          const json = (await res.json()) as { outreach?: OutreachRecord };
          if (json.outreach) setSavedOutreach(json.outreach);
          setAutoSaveState("saved");
        } else {
          if (res.status === 403) {
            const errJson = (await res.json()) as {
              error?: string;
              code?: string;
            };
            if (errJson.code === "FREE_PLAN_LIMIT_REACHED") {
              setLimitReached(true);
            }
          }
          setAutoSaveState("idle");
        }
      } catch {
        setAutoSaveState("idle");
      }
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [subject, body, founder, savedOutreach?.status]);

  const variants: EmailDraft[] = useMemo(() => {
    if (!match || !profile) return [];
    return generateEmailVariants(match, profile);
  }, [match, profile]);

  const wordCount = useMemo(() => countWords(body), [body]);
  const similarityWarning = useMemo(
    () =>
      limitReached
        ? { similar: false, maxSimilarity: 0 }
        : findSimilarDraftWarning(body, otherDraftBodies),
    [body, otherDraftBodies, limitReached]
  );

  const emailStatus = founder?.email_status ?? "unknown";
  const founderToAddress =
    emailStatus === "unknown" ? "" : founder?.email_guess?.trim() ?? "";

  const factsUsed = useMemo(() => {
    const list: string[] = [];
    if (profile?.name) list.push(`Your name: ${profile.name}`);
    if (profile?.city) list.push(`Your city: ${profile.city}`);
    if (startup?.name) {
      list.push(
        `Startup: ${startup.name}${startup.sector ? `, ${startup.sector}` : ""}`
      );
    }
    if (founder?.public_fact) {
      list.push(`Founder fact: ${founder.public_fact}`);
    }
    if (match?.overlaps?.length) {
      for (const o of match.overlaps) {
        list.push(`Shared ${o.kind}: ${o.label}`);
      }
    } else if (match?.reason) {
      list.push(match.reason);
    }
    if (profile?.companies?.length) {
      list.push(`Past companies: ${profile.companies.slice(0, 2).join(", ")}`);
    }
    if (profile?.skills?.length) {
      list.push(`Skills: ${profile.skills.slice(0, 3).join(", ")}`);
    }
    return list;
  }, [profile, match, startup, founder]);

  const claimsAnalysis = useMemo(
    () =>
      limitReached
        ? { items: [], backedCount: 0, totalCount: 0 }
        : analyzeDraftClaims(body, factsUsed),
    [body, factsUsed, limitReached]
  );

  function handleSelectVariant(variant: EmailDraft) {
    setSelectedVariant(variant.variant);
    setSubject(variant.subject);
    setBody(variant.body);
    setActionError(null);
    setActionSuccess(null);
  }

  async function ensureDraftQuotaClaimed(): Promise<boolean> {
    if (limitReached) return false;
    if (savedOutreach) return true;
    if (!founder || !subject.trim() || !body.trim()) return true;

    try {
      const res = await fetch("/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founder_id: founder.id,
          subject: subject.trim(),
          body: body.trim(),
          status: "draft",
        }),
      });
      const json = (await res.json()) as {
        outreach?: OutreachRecord;
        error?: string;
        code?: string;
      };
      if (!res.ok) {
        if (res.status === 403 || json.code === "FREE_PLAN_LIMIT_REACHED") {
          setLimitReached(true);
          setActionError(
            json.error ?? "Free plan limit reached (5 of 5 email drafts used)."
          );
          return false;
        }
        return true;
      }
      if (json.outreach) {
        setSavedOutreach(json.outreach);
      }
      return true;
    } catch {
      return true;
    }
  }

  async function handleCopy() {
    setActionError(null);
    const allowed = await ensureDraftQuotaClaimed();
    if (!allowed) return;
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      setCopied(true);
      setAskDidSend(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError("Could not access clipboard. Select and copy manually.");
    }
  }

  function handleOpenMailClient() {
    void ensureDraftQuotaClaimed().then((allowed) => {
      if (allowed) {
        setAskDidSend(true);
      }
    });
  }

  async function handleConfirmSent(didSend: boolean) {
    if (!founder) return;
    setAskDidSend(false);
    if (!didSend) return;

    setIsUpdatingStatus(true);
    setActionError(null);
    try {
      const res = await fetch("/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founder_id: founder.id,
          subject: subject.trim(),
          body: body.trim(),
          status: "sent",
        }),
      });
      const json = (await res.json()) as {
        outreach?: OutreachRecord;
        error?: string;
        code?: string;
      };
      if (!res.ok) {
        if (res.status === 403 || json.code === "FREE_PLAN_LIMIT_REACHED") {
          setLimitReached(true);
        }
        setActionError(json.error ?? "Failed to update outreach status.");
        return;
      }
      if (json.outreach) setSavedOutreach(json.outreach);
      setActionSuccess("Marked as sent with timestamp in your tracker.");
    } catch {
      setActionError("Network error while updating status.");
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  async function handleJoinProWaitlist() {
    setJoiningWaitlist(true);
    setActionError(null);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "pro" }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setActionError(json.error ?? "Could not join Pro waitlist.");
        return;
      }
      setWaitlistJoined(true);
      setActionSuccess(
        "You're on the Pro waitlist! We'll notify you when unlimited drafts launch."
      );
    } catch {
      setActionError("Network error while joining Pro waitlist.");
    } finally {
      setJoiningWaitlist(false);
    }
  }

  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    founderToAddress
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const outlookHref = `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(
    founderToAddress
  )}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const mailtoHref = `mailto:${encodeURIComponent(
    founderToAddress
  )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
      <div className="mx-auto max-w-6xl space-y-6">
        <StepProgress currentStep={4} founderId={founder?.id} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={founder ? `/people/${founder.id}` : "/people"}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ds-text-muted)] transition hover:text-[var(--ds-text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Profile View
          </Link>
        </div>

        {isLoading && (
          <div className="grid gap-6 lg:grid-cols-12" aria-busy="true">
            <Skeleton className="h-80 rounded-2xl lg:col-span-4" />
            <Skeleton className="h-96 rounded-2xl lg:col-span-8" />
          </div>
        )}

        {!isLoading && errorMessage && (
          <ToastBanner
            variant="error"
            title="Could not open email composer"
            description={errorMessage}
          />
        )}

        {!isLoading && !errorMessage && founder && startup && !profile && (
          <EmptyState
            icon={UserCheck}
            title="Save your background first"
            description={`Your email is generated strictly from your saved profile and real overlaps with ${founder.name}. Complete Step 1 first.`}
            actionLabel="Go to Step 1: Add Background"
            actionHref="/start"
          />
        )}

        {!isLoading && !errorMessage && founder && startup && profile && match && (
          <div className="animate-fade-up grid gap-6 lg:grid-cols-12">
            {/* Left Column: Founder Summary & Facts Used */}
            <div className="space-y-5 lg:col-span-4">
              <Card>
                <Badge variant="mono">Recipient Summary</Badge>
                <h1 className="mt-2.5 text-xl font-bold tracking-tight text-[var(--ds-text)]">
                  {founder.name}
                </h1>
                <p className="mt-0.5 text-sm text-[var(--ds-text-muted)]">
                  {founder.role || "Founder"} at{" "}
                  <span className="font-semibold text-[var(--ds-text)]">
                    {startup.name}
                  </span>
                </p>

                <div className="mt-4 space-y-2 border-t border-[var(--ds-border)] pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] tracking-wider text-[var(--ds-text-subtle)] uppercase">
                      Email Status
                    </span>
                    <Badge
                      variant={emailStatusBadgeVariant(founder.email_status)}
                      className="capitalize"
                    >
                      {founder.email_status || "unknown"}
                    </Badge>
                  </div>

                  {emailStatus === "unknown" ? (
                    <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                      Founder email is unverified. &ldquo;To&rdquo; is left empty
                      when opening your mail app—add the address manually before
                      sending.
                    </p>
                  ) : (
                    <p className="font-mono text-xs text-[var(--ds-text)]">
                      {founder.email_guess}
                    </p>
                  )}
                </div>

                {savedOutreach && (
                  <div className="mt-4 flex items-center justify-between border-t border-[var(--ds-border)] pt-3">
                    <span className="font-mono text-[10px] text-[var(--ds-text-subtle)] uppercase">
                      Tracker Status
                    </span>
                    <Badge variant="accent" className="capitalize">
                      {savedOutreach.status.replace("_", " ")}
                    </Badge>
                  </div>
                )}
              </Card>

              <Card>
                <h2 className="font-mono text-[11px] font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
                  Facts Used in This Email
                </h2>
                <ul className="mt-3 space-y-2 text-xs text-[var(--ds-text-muted)]">
                  {factsUsed.map((fact, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400"
                        aria-hidden="true"
                      />
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>
                {profile.companies.length > 0 && (
                  <p className="mt-3 rounded-xl border border-[var(--warning)]/35 bg-[var(--warning)]/10 px-3 py-2 text-[11px] leading-relaxed text-[var(--ink)]">
                    Please confirm your claimed past employer (
                    <span className="font-semibold">
                      {profile.companies.slice(0, 2).join(", ")}
                    </span>
                    ) is accurate before sending.
                  </p>
                )}
              </Card>
            </div>

            {/* Right Column: Tone Tabs, Editor, Real Send & Test Send */}
            <div className="space-y-5 lg:col-span-8">
              <Card className="relative overflow-hidden">
                {limitReached && (
                  <div
                    role="alert"
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[var(--card)]/35 p-6 text-center backdrop-blur-[2px]"
                  >
                    <div className="max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)]/95 p-6 shadow-2xl backdrop-blur-md">
                      <Badge variant="warning">Free Plan Limit Reached</Badge>
                      <h2 className="font-display mt-3 text-xl font-semibold text-[var(--ink)]">
                        5 of 5 email drafts used
                      </h2>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
                        You&apos;ve used all 5 drafts on the Free plan. You can
                        still edit your 5 existing drafts, or upgrade to Pro for
                        unlimited drafts.
                      </p>
                      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                        <Link
                          href="/settings"
                          className={cn(
                            buttonVariants({ variant: "primary", size: "sm" })
                          )}
                        >
                          Go to Plans
                        </Link>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setProModalOpen(true)}
                        >
                          Get Pro Plan
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={joiningWaitlist || waitlistJoined}
                          onClick={() => void handleJoinProWaitlist()}
                        >
                          {waitlistJoined
                            ? "Joined Pro waitlist"
                            : joiningWaitlist
                            ? "Joining..."
                            : "Join Pro waitlist"}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                <div
                  className={cn(
                    limitReached && "pointer-events-none select-none blur-[5px] opacity-65"
                  )}
                >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[11px] font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
                    Choose Tone Variant
                  </p>
                  <span className="font-mono text-[11px] text-[var(--ds-text-subtle)]">
                    {autoSaveState === "saving"
                      ? "Auto-saving draft..."
                      : autoSaveState === "saved"
                      ? "Draft auto-saved"
                      : "Auto-save active"}
                  </span>
                </div>

                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                  {variants.map((v) => {
                    const active = selectedVariant === v.variant;
                    return (
                      <button
                        key={v.variant}
                        type="button"
                        onClick={() => handleSelectVariant(v)}
                        className={cn(
                          "rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]",
                          active
                            ? "border-[var(--primary)]/50 bg-[var(--primary)]/12 shadow-sm"
                            : "border-[var(--ds-border)] bg-[var(--ds-surface-1)] hover:border-[var(--ds-border-strong)]"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--ds-text)]">
                            {v.label}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--ds-text-subtle)]">
                            {v.wordCount}w
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[var(--ds-text-muted)]">
                          {v.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="email-subject"
                      className="block font-mono text-[11px] font-medium tracking-wider text-[var(--ds-text-muted)] uppercase"
                    >
                      Subject
                    </label>
                    <input
                      id="email-subject"
                      type="text"
                      maxLength={150}
                      readOnly={limitReached}
                      value={subject}
                      onChange={(event) => setSubject(event.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-3.5 py-2.5 text-sm text-[var(--ds-text)] focus:border-[var(--ds-border-glow)] focus:ring-2 focus:ring-[var(--ds-ring)] focus:outline-none read-only:opacity-60"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="email-body"
                        className="block font-mono text-[11px] font-medium tracking-wider text-[var(--ds-text-muted)] uppercase"
                      >
                        Body
                      </label>
                      <Badge
                        variant={wordCount <= 120 ? "success" : "warning"}
                        className="font-mono"
                      >
                        {wordCount} / 120 words
                      </Badge>
                    </div>
                    <textarea
                      id="email-body"
                      rows={8}
                      maxLength={2000}
                      readOnly={limitReached}
                      value={body}
                      onChange={(event) => setBody(event.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] p-3.5 text-sm leading-relaxed text-[var(--ds-text)] focus:border-[var(--ds-border-glow)] focus:ring-2 focus:ring-[var(--ds-ring)] focus:outline-none read-only:opacity-60"
                    />
                  </div>

                    {similarityWarning.similar && (
                      <div
                        role="status"
                        className="rounded-xl border border-[var(--warning)]/40 bg-[var(--warning)]/10 px-3.5 py-2.5 text-xs text-[var(--ink)]"
                      >
                        This draft shares {similarityWarning.maxSimilarity}% of
                        its phrasing with another founder&apos;s draft—personalize
                        a sentence before sending.
                      </div>
                    )}

                    {/* Claims Check */}
                    {claimsAnalysis.totalCount > 0 && (
                      <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-semibold tracking-wider text-[var(--ds-text-muted)] uppercase">
                            Claims Check
                          </span>
                          <Badge
                            variant={
                              claimsAnalysis.backedCount ===
                              claimsAnalysis.totalCount
                                ? "success"
                                : "default"
                            }
                          >
                            {claimsAnalysis.backedCount} /{" "}
                            {claimsAnalysis.totalCount} backed by facts
                          </Badge>
                        </div>
                        <ul className="mt-2.5 space-y-2">
                          {claimsAnalysis.items.map((item, idx) => (
                            <li
                              key={`${idx}-${item.sentence.slice(0, 20)}`}
                              className="flex flex-col gap-1 rounded-lg border border-[var(--ds-border)] bg-[var(--card)] px-3 py-2 text-xs"
                            >
                              <span className="text-[var(--ds-text)]">
                                {item.sentence}
                              </span>
                              <div className="flex items-center justify-between gap-2">
                                {item.backed ? (
                                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[var(--success)]">
                                    <Check
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                    Backed by facts
                                  </span>
                                ) : (
                                  <span className="font-mono text-[10px] text-[var(--ds-text-muted)]">
                                    Not from your facts (optional edit)
                                  </span>
                                )}
                                {item.matchedFact && (
                                  <span className="truncate font-mono text-[10px] text-[var(--ds-text-subtle)]">
                                    {item.matchedFact}
                                  </span>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Real Outreach Buttons (User's Own Mail) */}
                  {!limitReached && (
                    <div className="space-y-2.5 border-t border-[var(--ds-border)] pt-4">
                      <p className="font-mono text-[10px] font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
                        Send from your own email
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <a
                          href={gmailHref}
                          target="_blank"
                          rel="noreferrer"
                          onClick={handleOpenMailClient}
                          className={cn(
                            buttonVariants({ variant: "primary", size: "sm" })
                          )}
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          Open in Gmail
                        </a>

                        <a
                          href={outlookHref}
                          target="_blank"
                          rel="noreferrer"
                          onClick={handleOpenMailClient}
                          className={cn(
                            buttonVariants({ variant: "secondary", size: "sm" })
                          )}
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          Open in Outlook web
                        </a>

                        <a
                          href={mailtoHref}
                          onClick={handleOpenMailClient}
                          className={cn(
                            buttonVariants({ variant: "secondary", size: "sm" })
                          )}
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          Open in mail app
                        </a>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void handleCopy()}
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          {copied ? "Copied!" : "Copy email"}
                        </Button>
                      </div>

                      {askDidSend && (
                      <div className="animate-scale-in flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--primary)]/35 bg-[var(--primary)]/10 px-4 py-3 text-xs text-[var(--ds-text)]">
                        <span className="font-medium">
                          Did you send this email?
                        </span>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            disabled={isUpdatingStatus}
                            onClick={() => void handleConfirmSent(true)}
                          >
                            Yes, mark as sent
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => void handleConfirmSent(false)}
                          >
                            Not yet
                          </Button>
                        </div>
                      </div>
                    )}
                    </div>
                  )}

                    {limitReached && (
                      <div
                        role="alert"
                        className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--warning)]/45 bg-[var(--warning)]/10 px-4 py-3 text-xs text-[var(--ink)]"
                      >
                        <div>
                          <p className="font-semibold">
                            Free plan limit reached (5 of 5 email drafts used)
                          </p>
                          <p className="mt-0.5 text-[var(--muted)]">
                            You can still edit your 5 existing drafts, or join
                            the Pro waitlist for unlimited drafts.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() => setProModalOpen(true)}
                          >
                            Get Pro Plan
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={joiningWaitlist || waitlistJoined}
                            onClick={() => void handleJoinProWaitlist()}
                          >
                            {waitlistJoined
                              ? "Joined Pro waitlist"
                              : joiningWaitlist
                              ? "Joining..."
                              : "Join Pro waitlist"}
                          </Button>
                        </div>
                      </div>
                    )}

                    {actionError && (
                      <ToastBanner
                        variant="error"
                        title={actionError}
                        className="mt-4"
                        onClose={() => setActionError(null)}
                      />
                    )}

                    {actionSuccess && (
                      <ToastBanner
                        variant="success"
                        title={actionSuccess}
                        className="mt-4"
                        onClose={() => setActionSuccess(null)}
                      />
                    )}
                </div>
                </div>
              </Card>
            </div>
          </div>
        )}
        <ProPlanContactModal
          open={proModalOpen}
          onClose={() => setProModalOpen(false)}
          userName={profile?.name ?? null}
        />
      </div>
  );
}

export default function EmailReviewPage() {
  return (
    <Suspense
      fallback={
          <div className="mx-auto max-w-6xl space-y-4" aria-busy="true">
            <Skeleton className="h-14 rounded-2xl" />
            <Skeleton className="h-80 rounded-2xl" />
          </div>
      }
    >
      <EmailReviewContent />
    </Suspense>
  );
}
