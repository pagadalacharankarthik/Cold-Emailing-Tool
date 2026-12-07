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
      "In 5 quick steps you'll add your background, find Indian startup founders who share your college, past companies, or skills, write honest fact-grounded emails, and track replies.",
    href: "/dashboard",
  },
  {
    title: "Quick Workspace Navigation",
    description:
      "Use the left sidebar (or bottom bar on mobile) to move between Dashboard, Start, People, Emails, Tracker, and Explore. Press Cmd/Ctrl+K anytime to jump to any page or founder.",
    href: "/dashboard",
    selector: '[data-tour="sidebar"]',
  },
  {
    title: "Step 1 · Add Your Background",
    description:
      "Upload your CV PDF—it's parsed privately inside your browser and never stored as a file. Confirm your colleges, past companies, skills, and city to unlock personalized matches.",
    href: "/start",
  },
  {
    title: "Step 2 · Ranked Founder Matches",
    description:
      "Founders are ranked transparently (+3 shared college, +3 shared company, +2 skill/sector, +1 city). Open any card to read their career timeline, startup story, and verified sources.",
    href: "/people",
  },
  {
    title: "Step 4 · Fact-Locked Email Composer",
    description:
      "Choose from three concise (<120 word) tone variants built strictly from your confirmed facts. Check the Facts Used panel so you never send generic or invented claims.",
    href: "/email",
  },
  {
    title: "Send From Your Own Inbox",
    description:
      "Click Open in Gmail, Outlook, or your mail app to send directly from your real address—so replies land in your thread. Confirm 'Did you send this?' to log it automatically.",
    href: "/email",
  },
  {
    title: "Step 5 · Outreach Tracker & Follow-ups",
    description:
      "Manage every conversation in Table or Kanban view, keep private notes, and get automatic 5-day follow-up reminders when a founder hasn't replied yet.",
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
          // Mark seen locally immediately so it only auto-opens once on first run
          try {
            window.localStorage.setItem(LOCAL_TOUR_KEY, "1");
          } catch {
            // Ignore
          }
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

  // Replay listener from Help menu or Dashboard button
  React.useEffect(() => {
    function onReplay() {
      setStepIndex(0);
      setOpen(true);
    }
    window.addEventListener("fr-replay-tour", onReplay);
    return () => window.removeEventListener("fr-replay-tour", onReplay);
  }, []);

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
    persistTour(true, nextIdx);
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
        <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
          <div
            className="h-full rounded-full bg-[var(--primary)] transition-[width] duration-300 ease-out"
            style={{
              width: `${((stepIndex + 1) / TOUR_STEPS.length) * 100}%`,
            }}
          />
        </div>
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

        <h3 className="font-display mt-2 text-lg font-semibold text-[var(--ink)]">
          {current.title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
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
