"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StepDefinition {
  step: number;
  label: string;
  href: string;
}

const DEFAULT_STEPS: StepDefinition[] = [
  { step: 1, label: "Background", href: "/start" },
  { step: 2, label: "People", href: "/people" },
  { step: 3, label: "Profile", href: "/people" },
  { step: 4, label: "Email", href: "/people" },
  { step: 5, label: "Tracker", href: "/tracker" },
];

interface StepProgressProps {
  currentStep: 1 | 2 | 3 | 4 | 5;
  founderId?: string;
  className?: string;
}

export function StepProgress({
  currentStep,
  founderId,
  className,
}: StepProgressProps) {
  const [blockedStep, setBlockedStep] = useState<3 | 4 | null>(null);

  const steps = DEFAULT_STEPS.map((item) => {
    if (item.step === 3 && founderId) {
      return { ...item, href: `/people/${founderId}` };
    }
    if (item.step === 4 && founderId) {
      return { ...item, href: `/email/${founderId}` };
    }
    return item;
  });

  const progressPct = ((currentStep - 1) / (steps.length - 1)) * 100;

  return (
    <>
      <nav
        aria-label="Workflow progress"
        className={cn("ds-glass rounded-2xl px-4 py-3.5 sm:px-5", className)}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-medium tracking-wider text-[var(--ds-text-muted)] uppercase">
            Workflow · Step {currentStep} of {steps.length}
          </span>
          <span className="font-mono text-[11px] text-[var(--ds-text-subtle)]">
            {Math.round(progressPct)}% complete
          </span>
        </div>

        {/* Smooth progress bar */}
        <div className="relative mb-3.5 h-1 w-full overflow-hidden rounded-full bg-[var(--ds-surface-2)]">
          <div
            className="ds-gradient-primary h-full rounded-full transition-[width] duration-500 ease-out"
            style={{ width: `${Math.max(8, progressPct)}%` }}
          />
        </div>

        <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {steps.map((item) => {
            const isCurrent = item.step === currentStep;
            const isCompleted = item.step < currentStep;
            const needsFounderSelection =
              !founderId && (item.step === 3 || item.step === 4);

            const itemClasses = cn(
              "flex w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]",
              isCurrent
                ? "border-[var(--primary)]/45 bg-[var(--primary)]/12 text-[var(--ds-text)] shadow-sm"
                : isCompleted
                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300 [.ds-root[data-theme='light']_&]:text-emerald-700 hover:border-emerald-500/40"
                : "border-transparent bg-transparent text-[var(--ds-text-subtle)] hover:border-[var(--ds-border)] hover:bg-[var(--ds-surface-2)] hover:text-[var(--ds-text-muted)]"
            );

            const badgeEl = (
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-semibold",
                  isCurrent
                    ? "ds-gradient-primary text-white"
                    : isCompleted
                    ? "bg-emerald-500/20 text-emerald-300 [.ds-root[data-theme='light']_&]:text-emerald-700"
                    : "bg-[var(--ds-surface-2)] text-[var(--ds-text-subtle)]"
                )}
              >
                {isCompleted ? (
                  <Check className="h-3 w-3" aria-hidden="true" />
                ) : (
                  item.step
                )}
              </span>
            );

            if (needsFounderSelection && !isCurrent) {
              return (
                <li key={item.step}>
                  <button
                    type="button"
                    onClick={() => setBlockedStep(item.step as 3 | 4)}
                    className={itemClasses}
                  >
                    {badgeEl}
                    <span className="hidden truncate sm:inline">
                      {item.label}
                    </span>
                  </button>
                </li>
              );
            }

            return (
              <li key={item.step}>
                <Link
                  href={item.href}
                  aria-current={isCurrent ? "step" : undefined}
                  className={itemClasses}
                >
                  {badgeEl}
                  <span className="hidden truncate sm:inline">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>

      {blockedStep && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select a founder first"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-xs"
          onClick={() => setBlockedStep(null)}
        >
          <div
            className="animate-scale-in w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[var(--ink)]">
                {blockedStep === 4
                  ? "Select an email / founder first"
                  : "Select a founder first"}
              </h2>
              <button
                type="button"
                onClick={() => setBlockedStep(null)}
                aria-label="Close message"
                className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
              {blockedStep === 4
                ? "Please select a founder from People (Step 2) or click Write Email on a match card before moving to Step 4: Email."
                : "Please pick a founder from Step 2 (People) to view their full profile and story."}
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setBlockedStep(null)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]"
              >
                OK
              </button>
              <Link
                href="/people"
                onClick={() => setBlockedStep(null)}
                className="rounded-xl bg-[var(--primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--primary-ink)] hover:bg-[var(--primary-hover)]"
              >
                Go to People
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
