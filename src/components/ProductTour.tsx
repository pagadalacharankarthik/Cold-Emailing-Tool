"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, X } from "lucide-react";

interface TourStep {
  title: string;
  description: string;
  href: string;
  selector?: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: "Welcome to FounderReach India",
    description:
      "Take a quick 30-second tour of how you match with Indian startup founders and track outreach.",
    href: "/dashboard",
  },
  {
    title: "Workspace Navigation",
    description:
      "Use the sidebar (or bottom bar on mobile) to switch between Dashboard, Start, People, Emails, Tracker, and Explore.",
    href: "/dashboard",
    selector: '[data-tour="sidebar"]',
  },
  {
    title: "Step 1 · Add Your Background",
    description:
      "Upload your CV PDF (parsed locally in your browser) or add your colleges, companies, and skills.",
    href: "/start",
  },
  {
    title: "Step 2 · Ranked Matches & Reasons",
    description:
      "See founders ranked by verified overlaps—shared colleges, past companies, skills, and city.",
    href: "/people",
  },
  {
    title: "Step 4 · Fact-Locked Email Composer",
    description:
      "Pick a concise tone variant and inspect the Facts Used panel so every email states only true facts.",
    href: "/email",
  },
  {
    title: "Send From Your Own Mailbox",
    description:
      "Open drafts directly in Gmail, Outlook, or your mail app, then confirm 'Did you send this?' to log it.",
    href: "/email",
  },
  {
    title: "Tracker & Command Palette",
    description:
      "Track replies and 5-day follow-ups in Table or Kanban view, or press Cmd/Ctrl+K anytime to jump anywhere.",
    href: "/tracker",
    selector: '[data-tour="command-palette"]',
  },
];

const LOCAL_TOUR_KEY = "fr_tour_completed";

export function ProductTour() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [stepIndex, setStepIndex] = React.useState(0);

  const persistTour = React.useCallback(
    (completed: boolean, step: number) => {
      try {
        if (completed) {
          window.localStorage.setItem(LOCAL_TOUR_KEY, "1");
        } else {
          window.localStorage.removeItem(LOCAL_TOUR_KEY);
        }
      } catch {
        // Ignore storage errors
      }
      fetch("/api/profile/tour", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tour_completed: completed,
          tour_step: step,
        }),
      }).catch(() => {});
    },
    []
  );

  // Auto-start once on first run if not completed
  React.useEffect(() => {
    let cancelled = false;
    try {
      if (window.localStorage.getItem(LOCAL_TOUR_KEY) === "1") {
        return;
      }
    } catch {
      // Continue
    }

    fetch("/api/profile/tour")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (!data.tour_completed) {
          setStepIndex(
            typeof data.tour_step === "number" &&
              data.tour_step < TOUR_STEPS.length
              ? data.tour_step
              : 0
          );
          setOpen(true);
        } else {
          try {
            window.localStorage.setItem(LOCAL_TOUR_KEY, "1");
          } catch {
            // Ignore
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  // Replay listener from Help menu
  React.useEffect(() => {
    function onReplay() {
      setStepIndex(0);
      setOpen(true);
      persistTour(false, 0);
    }
    window.addEventListener("fr-replay-tour", onReplay);
    return () => window.removeEventListener("fr-replay-tour", onReplay);
  }, [persistTour]);

  // Esc key closes tour
  React.useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        persistTour(true, stepIndex);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, stepIndex, persistTour]);

  // Highlight target element when present
  React.useEffect(() => {
    if (!open) return;
    const step = TOUR_STEPS[stepIndex];
    if (!step?.selector) return;
    const el = document.querySelector<HTMLElement>(step.selector);
    if (!el) return;
    el.classList.add("ring-2", "ring-[var(--primary)]");
    return () => {
      el.classList.remove("ring-2", "ring-[var(--primary)]");
    };
  }, [open, stepIndex]);

  if (!open) return null;

  const current = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  function goToStep(nextIdx: number) {
    setStepIndex(nextIdx);
    persistTour(false, nextIdx);
    const targetHref = TOUR_STEPS[nextIdx]?.href;
    if (targetHref) {
      router.push(targetHref);
    }
  }

  function finishTour() {
    setOpen(false);
    persistTour(true, stepIndex);
  }

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={`Product tour step ${stepIndex + 1} of ${TOUR_STEPS.length}`}
      className="fixed inset-x-3 bottom-20 z-50 md:inset-x-auto md:bottom-6 md:right-6 md:w-96"
    >
      <div className="animate-scale-in rounded-2xl border border-[var(--primary)]/50 bg-[var(--card)] p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--primary)] uppercase">
            Tour · {stepIndex + 1} of {TOUR_STEPS.length}
          </span>
          <button
            type="button"
            onClick={finishTour}
            aria-label="Close product tour"
            className="rounded-lg p-1 text-[var(--muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <h3 className="mt-2 text-base font-semibold text-[var(--ink)]">
          {current.title}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
          {current.description}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
          <button
            type="button"
            onClick={finishTour}
            className="text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
          >
            Skip tour
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => goToStep(stepIndex - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)]"
              >
                <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? finishTour() : goToStep(stepIndex + 1))}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-[var(--primary-ink)] hover:bg-[var(--primary-hover)]"
            >
              {isLast ? "Done" : "Next"}
              {!isLast && <ArrowRight className="h-3 w-3" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
