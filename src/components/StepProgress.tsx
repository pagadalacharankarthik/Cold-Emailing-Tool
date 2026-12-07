"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Info, X } from "lucide-react";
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
  const [notice, setNotice] = useState<string | null>(null);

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
                  onClick={() =>
                    setNotice(
                      "Please select an email for cold outreach to move to the next step."
                    )
                  }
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

      {notice && (
        <div
          role="status"
          className="animate-fade-up mt-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--primary)]/35 bg-[var(--primary)]/10 px-3 py-2 text-xs text-[var(--ink)]"
        >
          <span className="inline-flex items-center gap-2">
            <Info
              className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]"
              aria-hidden="true"
            />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="rounded p-0.5 text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </nav>
  );
}
