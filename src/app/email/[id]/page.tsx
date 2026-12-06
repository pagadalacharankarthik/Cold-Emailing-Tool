"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Stepper } from "@/components/Stepper";
import {
  countWords,
  generateEmailVariants,
  type EmailDraft,
  type TemplateVariant,
} from "@/lib/email-template";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { FounderMatch } from "@/lib/match";
import type { Founder, OutreachRecord, Startup, UserProfile } from "@/lib/types";

const EMAIL_STORAGE_KEY = "cold_outreach_user_email";

interface FounderEmailResponse {
  founder?: Founder;
  startup?: Startup;
  profile?: UserProfile | null;
  match?: FounderMatch | null;
  outreach?: OutreachRecord | null;
  error?: string;
}

function EmailReviewContent() {
  const params = useParams<{ id: string }>();
  const founderId = params?.id ?? "";

  const [founder, setFounder] = useState<Founder | null>(null);
  const [startup, setStartup] = useState<Startup | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [match, setMatch] = useState<FounderMatch | null>(null);
  const [savedOutreach, setSavedOutreach] = useState<OutreachRecord | null>(null);

  const [selectedVariant, setSelectedVariant] =
    useState<TemplateVariant>("overlap-led");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  const [selfEmail, setSelfEmail] = useState("");
  const [confirmSelfChecked, setConfirmSelfChecked] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [copied, setCopied] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Strictly optional, off by default
  const [showLocalAi, setShowLocalAi] = useState(false);
  const [isPolishingAi, setIsPolishingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPreviewBody, setAiPreviewBody] = useState<string | null>(null);

  const fetchDetail = useCallback(async () => {
    const res = await fetch(`/api/people/${encodeURIComponent(founderId)}`);
    const json = (await res.json()) as FounderEmailResponse;
    if (!res.ok) {
      throw new Error(json.error ?? "Failed to load email builder.");
    }
    return json;
  }, [founderId]);

  useEffect(() => {
    if (!founderId) return;
    let cancelled = false;

    fetchDetail()
      .then((json) => {
        if (cancelled) return;

        const cachedEmail = window.localStorage.getItem(EMAIL_STORAGE_KEY);
        if (cachedEmail) {
          setSelfEmail(cachedEmail);
        } else {
          const supabase = createSupabaseBrowserClient();
          supabase.auth
            .getUser()
            .then(({ data }) => {
              if (!cancelled && data.user?.email) {
                setSelfEmail(data.user.email);
              }
            })
            .catch(() => {});
        }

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

        if (loadedOutreach) {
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
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Network error while loading email review."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchDetail, founderId]);

  const variants: EmailDraft[] = useMemo(() => {
    if (!match || !profile) return [];
    return generateEmailVariants(match, profile);
  }, [match, profile]);

  const wordCount = useMemo(() => countWords(body), [body]);

  function handleSelectVariant(variant: EmailDraft) {
    setSelectedVariant(variant.variant);
    setSubject(variant.subject);
    setBody(variant.body);
    setActionError(null);
    setActionSuccess(null);
    setAiPreviewBody(null);
  }

  async function handleCopy() {
    setActionError(null);
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError("Could not access clipboard. Select and copy manually.");
    }
  }

  async function handleSaveDraft() {
    if (!founder) return;
    setActionError(null);
    setActionSuccess(null);
    setIsSavingDraft(true);

    try {
      const res = await fetch("/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founder_id: founder.id,
          subject,
          body,
          status: savedOutreach?.status === "sent" ? "sent" : "draft",
        }),
      });
      const json = (await res.json()) as {
        outreach?: OutreachRecord;
        error?: string;
      };
      if (!res.ok) {
        setActionError(json.error ?? "Failed to save draft.");
        return;
      }
      if (json.outreach) setSavedOutreach(json.outreach);
      setActionSuccess("Draft saved to outreach tracker.");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Network error while saving draft."
      );
    } finally {
      setIsSavingDraft(false);
    }
  }

  async function handleSendTestToMyself() {
    if (!founder) return;
    setActionError(null);
    setActionSuccess(null);

    const trimmedEmail = selfEmail.trim().toLowerCase();
    if (!trimmedEmail) {
      setActionError("Enter your email address before sending a preview.");
      return;
    }
    if (!confirmSelfChecked) {
      setActionError(
        "Please check the confirmation box verifying this is your own email address."
      );
      return;
    }

    window.localStorage.setItem(EMAIL_STORAGE_KEY, trimmedEmail);
    setIsSendingTest(true);

    try {
      const res = await fetch("/api/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founder_id: founder.id,
          recipient_email: trimmedEmail,
          confirmed_self_email: trimmedEmail,
          subject,
          body,
        }),
      });
      const json = (await res.json()) as {
        sentTo?: string;
        outreach?: OutreachRecord;
        error?: string;
      };
      if (!res.ok) {
        setActionError(json.error ?? "Failed to send preview email.");
        return;
      }
      if (json.outreach) setSavedOutreach(json.outreach);
      setActionSuccess(
        `Preview copy sent to ${json.sentTo ?? trimmedEmail} and recorded in your tracker.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Network error while sending preview email."
      );
    } finally {
      setIsSendingTest(false);
    }
  }

  async function handlePolishWithLocalAi() {
    setAiError(null);
    setAiPreviewBody(null);
    setIsPolishingAi(true);
    try {
      const { polishEmailWithBrowserAI } = await import("@/lib/local-ai-polish");
      const polished = await polishEmailWithBrowserAI(subject, body);
      setAiPreviewBody(polished.body);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : "Could not generate a wording suggestion right now. Your draft is unchanged."
      );
    } finally {
      setIsPolishingAi(false);
    }
  }

  const mailtoHref = `mailto:?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="space-y-6">
        <Stepper currentStep={4} founderId={founder?.id} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={founder ? `/people/${founder.id}` : "/people"}
            className="text-xs font-medium text-slate-600 transition hover:text-slate-900"
          >
            ← Back to Profile View
          </Link>
          <Link
            href="/tracker"
            className="text-xs font-semibold text-indigo-600 hover:underline"
          >
            Go to Step 5: Track Outreach →
          </Link>
        </div>

        {isLoading && (
          <div className="space-y-4" aria-busy="true">
            <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        )}

        {!isLoading && errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-950"
          >
            <h1 className="text-base font-semibold">Could not open email editor</h1>
            <p className="mt-1 text-sm text-red-800">{errorMessage}</p>
            <Link
              href="/people"
              className="mt-4 inline-block rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white"
            >
              Return to Step 2
            </Link>
          </div>
        )}

        {!isLoading && !errorMessage && founder && startup && !profile && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
            <h1 className="text-base font-semibold">
              Save your background first
            </h1>
            <p className="mt-1 text-sm text-amber-900">
              Your email is generated strictly from your saved profile and real
              overlaps with {founder.name}. Complete Step 1 first.
            </p>
            <Link
              href="/start"
              className="mt-4 inline-block rounded-lg bg-amber-800 px-4 py-2 text-xs font-semibold text-white"
            >
              Go to Step 1: Add Background →
            </Link>
          </div>
        )}

        {!isLoading && !errorMessage && founder && startup && profile && match && (
          <>
            {/* Header & Real Overlaps */}
            <section className="animate-fade-up rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
                    Step 4 of 5 · Review &amp; Send
                  </p>
                  <h1 className="mt-1 text-xl font-bold text-slate-900">
                    Email to {founder.name} ({startup.name})
                  </h1>
                  <p className="mt-1 text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">
                      Facts used:{" "}
                    </span>
                    {match.reason}
                  </p>
                </div>

                {savedOutreach && (
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 capitalize">
                    Saved status: {savedOutreach.status.replace("_", " ")}
                  </span>
                )}
              </div>

              {/* Template Variant Selector */}
              <div className="mt-5">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Choose an Approach
                </p>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                  {variants.map((v) => {
                    const active = selectedVariant === v.variant;
                    return (
                      <button
                        key={v.variant}
                        type="button"
                        onClick={() => handleSelectVariant(v)}
                        className={`rounded-lg border p-3 text-left transition ${
                          active
                            ? "border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-100"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {v.label}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {v.wordCount}w
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-600">
                          {v.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Editable Subject & Body */}
            <section className="animate-fade-up-delay-1 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="email-subject"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Subject
                  </label>
                  <input
                    id="email-subject"
                    type="text"
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="email-body"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Body
                    </label>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        wordCount < 120
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {wordCount} / 120 words
                    </span>
                  </div>
                  <textarea
                    id="email-body"
                    rows={9}
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 p-3.5 text-sm leading-relaxed text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={isSavingDraft}
                    onClick={handleSaveDraft}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                  >
                    {isSavingDraft ? "Saving..." : "Save Draft"}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    {copied ? "Copied!" : "Copy"}
                  </button>

                  <a
                    href={mailtoHref}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    Open in mail app
                  </a>
                </div>
              </div>
            </section>

            {/* Preview Send to Myself */}
            <section className="animate-fade-up-delay-2 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-semibold text-slate-900">
                  Send Preview to My Inbox
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Send a formatted copy to your own signed-in email to review
                  before emailing the founder via{" "}
                  <strong>Open in mail app</strong> or <strong>Copy</strong>.
                  Founders are never contacted automatically.
                </p>
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="self-email"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Your own email address
                  </label>
                  <input
                    id="self-email"
                    type="email"
                    value={selfEmail}
                    onChange={(event) => setSelfEmail(event.target.value)}
                    placeholder="you@gmail.com"
                    className="mt-1 w-full max-w-md rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={confirmSelfChecked}
                    onChange={(event) =>
                      setConfirmSelfChecked(event.target.checked)
                    }
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span>
                    I confirm this is my own email address (any founder or
                    startup email is blocked).
                  </span>
                </label>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={isSendingTest}
                    onClick={handleSendTestToMyself}
                    className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-60"
                  >
                    {isSendingTest
                      ? "Sending Preview..."
                      : "Send Preview to My Inbox"}
                  </button>
                </div>

                {actionError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900"
                  >
                    {actionError}
                  </div>
                )}

                {actionSuccess && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
                    <span>{actionSuccess}</span>
                    <Link
                      href="/tracker"
                      className="rounded-md bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800"
                    >
                      View in Step 5: Track Outreach →
                    </Link>
                  </div>
                )}
              </div>
            </section>

            {/* Optional Off-by-Default Local Wording Polish */}
            <section className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-700">
                    Optional · Off by default: Refine wording with browser AI
                  </p>
                  <p className="text-xs text-slate-600">
                    Runs a small AI model directly in your browser to smooth out
                    tone and flow while keeping your facts unchanged. Completely
                    optional—not needed to send or copy your email.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLocalAi((prev) => !prev)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {showLocalAi ? "Hide Option" : "Polish with local AI"}
                </button>
              </div>

              {showLocalAi && (
                <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    disabled={isPolishingAi}
                    onClick={handlePolishWithLocalAi}
                    className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-900 disabled:opacity-60"
                  >
                    {isPolishingAi
                      ? "Refining wording in your browser..."
                      : "Generate Wording Suggestion"}
                  </button>

                  {aiError && (
                    <p className="text-xs text-red-700">{aiError}</p>
                  )}

                  {aiPreviewBody && (
                    <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-4">
                      <p className="text-xs font-semibold text-slate-700">
                        Suggested wording (review facts before applying):
                      </p>
                      <p className="whitespace-pre-wrap text-xs text-slate-800">
                        {aiPreviewBody}
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setBody(aiPreviewBody);
                            setAiPreviewBody(null);
                          }}
                          className="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Apply Suggestion
                        </button>
                        <button
                          type="button"
                          onClick={() => setAiPreviewBody(null)}
                          className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
                        >
                          Discard
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

export default function EmailReviewPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          <div className="space-y-4" aria-busy="true">
            <div className="h-14 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        </main>
      }
    >
      <EmailReviewContent />
    </Suspense>
  );
}
