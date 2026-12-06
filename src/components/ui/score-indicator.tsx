import * as React from "react";
import { cn } from "@/lib/utils";

interface ScoreRingProps {
  score: number;
  max?: number;
  size?: number;
  label?: string;
  className?: string;
}

export function ScoreRing({
  score,
  max = 10,
  size = 56,
  label = "MATCH",
  className,
}: ScoreRingProps) {
  const clamped = Math.max(0, Math.min(score, max));
  const pct = max > 0 ? clamped / max : 0;
  const strokeWidth = 4.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct);
  const gradientId = React.useId();

  return (
    <div
      className={cn("inline-flex flex-col items-center gap-1", className)}
      aria-label={`${label} score ${score} out of ${max}`}
    >
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--ds-accent-violet)" />
              <stop offset="100%" stopColor="var(--ds-accent-cyan)" />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--ds-border-strong)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-500 ease-out"
          />
        </svg>
        <span className="absolute font-mono text-sm font-semibold text-[var(--ds-text)]">
          {score}
        </span>
      </div>
      {label && (
        <span className="font-mono text-[10px] tracking-widest text-[var(--ds-text-subtle)] uppercase">
          {label}
        </span>
      )}
    </div>
  );
}

interface ScoreBarProps {
  score: number;
  max?: number;
  label?: string;
  className?: string;
}

export function ScoreBar({
  score,
  max = 10,
  label = "Overlap strength",
  className,
}: ScoreBarProps) {
  const pct = Math.max(0, Math.min(100, Math.round((score / max) * 100)));

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ds-text-muted)]">
          {label}
        </span>
        <span className="font-mono text-xs font-semibold text-[var(--ds-text)]">
          {score}/{max}
        </span>
      </div>
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-[var(--ds-surface-2)] ring-1 ring-[var(--ds-border)]"
        role="progressbar"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={label}
      >
        <div
          className="ds-gradient-primary h-full rounded-full transition-[width] duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
