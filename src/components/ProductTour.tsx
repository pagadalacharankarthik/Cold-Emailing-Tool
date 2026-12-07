"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, X } from "lucide-react";

type Placement = "right" | "bottom" | "left" | "top" | "center";

interface TourStep {
  title: string;
  description: string;
  href: string;
  selector?: string;
  placement?: Placement;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: "Welcome to FounderReach India",
    description:
      "In 5 quick steps you'll add your background, find Indian startup founders who share your college, past companies, or skills, write honest fact-grounded emails, and track replies.",
    href: "/dashboard",
    placement: "center",
  },
  {
    title: "Hoverable Left Navigation",
    description:
      "Move your cursor over the left bar anytime to smoothly open it and switch between Dashboard, Start, People, Emails, Tracker, and Explore.",
    href: "/dashboard",
    selector: '[data-tour="sidebar"]',
    placement: "right",
  },
  {
    title: "Instant Command Search (Cmd/Ctrl + K)",
    description:
      "Click here or press Cmd/Ctrl+K from anywhere in the app to jump straight to any page or founder profile.",
    href: "/dashboard",
    selector: '[data-tour="command-palette"]',
    placement: "bottom",
  },
  {
    title: "Step 1 · Add Your Background",
    description:
      "Drop your CV PDF here—it's parsed privately inside your browser and never uploaded as a file. Confirm your colleges, companies, skills, and city below.",
    href: "/start",
    selector: '[data-tour="start-upload"]',
    placement: "bottom",
  },
  {
    title: "Step 2 · Ranked Founder Matches",
    description:
      "Founders are ranked deterministically (+3 shared college, +3 shared company, +2 skill/sector, +1 city). Open any profile to inspect their story and verified sources.",
    href: "/people",
    selector: '[data-tour="people-header"]',
    placement: "bottom",
  },
  {
    title: "Step 4 · Fact-Locked Emails & Inbox Send",
    description:
      "Review concise (<120 word) drafts locked to your verified facts, then open directly in Gmail, Outlook, or your mail app so replies land in your real inbox.",
    href: "/email",
    selector: '[data-tour="email-header"]',
    placement: "bottom",
  },
  {
    title: "Step 5 · Outreach Tracker & Follow-ups",
    description:
      "Organize drafts, sent emails, replies, and meetings in Table or Kanban view—with automatic 5-day follow-up reminders.",
    href: "/tracker",
    selector: '[data-tour="tracker-header"]',
    placement: "bottom",
  },
];

const LOCAL_TOUR_KEY = "fr_tour_completed";
const ACTIVE_TOUR_STEP_KEY = "fr_active_tour_step";

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

function computePopoverPosition(
  rect: RectBox | null,
  placement: Placement
): React.CSSProperties {
  if (typeof window === "undefined" || !rect || placement === "center") {
    return {
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
    };
  }

  const cardW = 360;
  const cardH = 220;
  const gap = 14;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let top = rect.top + rect.height + gap;
  let left = rect.left;

  if (placement === "right") {
    left = rect.left + rect.width + gap;
    top = rect.top + 16;
    if (left + cardW > vw - 16) {
      left = Math.max(16, vw - cardW - 16);
    }
  } else if (placement === "left") {
    left = rect.left - cardW - gap;
    top = rect.top;
  } else if (placement === "top") {
    top = rect.top - cardH - gap;
    left = rect.left;
  } else {
    // bottom
    top = rect.top + rect.height + gap;
    left = Math.min(rect.left, vw - cardW - 16);
  }

  top = Math.max(16, Math.min(top, vh - cardH - 16));
  left = Math.max(16, Math.min(left, vw - cardW - 16));

  return { top, left };
}

export function ProductTour() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [stepIndex, setStepIndex] = React.useState(0);
  const [targetRect, setTargetRect] = React.useState<RectBox | null>(null);
  const [isDesktop, setIsDesktop] = React.useState(true);

  React.useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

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

  // Resume active tour across route changes OR auto-start once on first run
  React.useEffect(() => {
    let cancelled = false;
    let resumeTimer = 0;

    try {
      const activeStepRaw = window.sessionStorage.getItem(ACTIVE_TOUR_STEP_KEY);
      if (activeStepRaw !== null) {
        const parsed = Number(activeStepRaw);
        if (Number.isInteger(parsed) && parsed >= 0 && parsed < TOUR_STEPS.length) {
          resumeTimer = window.setTimeout(() => {
            if (cancelled) return;
            setStepIndex(parsed);
            setOpen(true);
          }, 0);
          return () => {
            cancelled = true;
            window.clearTimeout(resumeTimer);
          };
        }
      }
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
          const initialStep =
            typeof data.tour_step === "number" &&
            data.tour_step < TOUR_STEPS.length
              ? data.tour_step
              : 0;
          try {
            window.localStorage.setItem(LOCAL_TOUR_KEY, "1");
            window.sessionStorage.setItem(
              ACTIVE_TOUR_STEP_KEY,
              String(initialStep)
            );
          } catch {
            // Ignore
          }
          setStepIndex(initialStep);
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
      window.clearTimeout(resumeTimer);
    };
  }, []);

  // Replay listener from Help menu or Navbar button
  React.useEffect(() => {
    function onReplay() {
      try {
        window.sessionStorage.setItem(ACTIVE_TOUR_STEP_KEY, "0");
      } catch {
        // Ignore
      }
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
        try {
          window.sessionStorage.removeItem(ACTIVE_TOUR_STEP_KEY);
        } catch {
          // Ignore
        }
        setOpen(false);
        persistTour(true, stepIndex);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, stepIndex, persistTour]);

  // Measure target element position smoothly (with retry after route transitions)
  React.useEffect(() => {
    if (!open) return;
    const step = TOUR_STEPS[stepIndex];
    if (!step?.selector) {
      return;
    }

    let attempts = 0;
    let timerId = 0;

    const measure = () => {
      const el = document.querySelector<HTMLElement>(step.selector!);
      if (!el) {
        if (attempts < 15) {
          attempts += 1;
          timerId = window.setTimeout(measure, 100);
        } else {
          setTargetRect(null);
        }
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) {
        if (attempts < 15) {
          attempts += 1;
          timerId = window.setTimeout(measure, 100);
        }
        return;
      }
      setTargetRect({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      });
    };

    measure();

    const onUpdate = () => {
      const el = document.querySelector<HTMLElement>(step.selector!);
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width > 0 || r.height > 0) {
        setTargetRect({
          top: r.top,
          left: r.left,
          width: r.width,
          height: r.height,
        });
      }
    };

    window.addEventListener("resize", onUpdate);
    window.addEventListener("scroll", onUpdate, { passive: true });
    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener("resize", onUpdate);
      window.removeEventListener("scroll", onUpdate);
    };
  }, [open, stepIndex]);

  if (!open) return null;

  const current = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  function goToStep(nextIdx: number) {
    try {
      window.sessionStorage.setItem(ACTIVE_TOUR_STEP_KEY, String(nextIdx));
    } catch {
      // Ignore
    }
    setStepIndex(nextIdx);
    persistTour(true, nextIdx);
    const targetHref = TOUR_STEPS[nextIdx]?.href;
    if (
      targetHref &&
      typeof window !== "undefined" &&
      window.location.pathname !== targetHref
    ) {
      router.push(targetHref);
    }
  }

  function finishTour() {
    try {
      window.sessionStorage.removeItem(ACTIVE_TOUR_STEP_KEY);
    } catch {
      // Ignore
    }
    setOpen(false);
    persistTour(true, stepIndex);
  }

  const activeTargetRect = current.selector ? targetRect : null;
  const desktopStyle = isDesktop
    ? computePopoverPosition(activeTargetRect, current.placement ?? "bottom")
    : undefined;

  return (
    <>
      {/* Spotlight highlight ring around target element (or soft dim for centered step) */}
      {activeTargetRect ? (
        <div
          aria-hidden="true"
          style={{
            top: Math.max(4, activeTargetRect.top - 4),
            left: Math.max(4, activeTargetRect.left - 4),
            width: activeTargetRect.width + 8,
            height: activeTargetRect.height + 8,
          }}
          className="pointer-events-none fixed z-40 rounded-2xl border-2 border-[var(--primary)] shadow-[0_0_0_9999px_rgba(16,18,24,0.45)] transition-all duration-300 ease-out"
        />
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px] transition-opacity duration-300"
        />
      )}

      {/* Floating Tour Popover */}
      <div
        role="dialog"
        aria-modal="false"
        aria-label={`Product tour step ${stepIndex + 1} of ${TOUR_STEPS.length}`}
        style={desktopStyle}
        className="fixed inset-x-3 bottom-20 z-50 transition-all duration-300 ease-out md:inset-x-auto md:bottom-auto md:w-[360px]"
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
    </>
  );
}
