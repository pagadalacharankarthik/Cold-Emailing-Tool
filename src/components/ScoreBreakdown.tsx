"use client";

import type { MatchOverlap, OverlapKind } from "@/lib/match";

const CATEGORIES: Array<{
  kind: OverlapKind;
  label: string;
  maxPoints: number;
}> = [
  { kind: "college", label: "College", maxPoints: 3 },
  { kind: "company", label: "Company", maxPoints: 3 },
  { kind: "interest", label: "Skill / Sector", maxPoints: 2 },
  { kind: "city", label: "City", maxPoints: 1 },
];

export function ScoreBreakdown({ overlaps }: { overlaps: MatchOverlap[] }) {
  return (
    <div
      aria-label="Score breakdown"
      className="grid gap-2 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] p-3 sm:grid-cols-2"
    >
      {CATEGORIES.map((cat) => {
        const matched = overlaps.filter((o) => o.kind === cat.kind);
        const pts = matched.reduce((sum, item) => sum + item.points, 0);
        const pct = Math.min(100, Math.round((pts / cat.maxPoints) * 100));
        const labels = matched.map((m) => m.label).join(", ");

        return (
          <div key={cat.kind} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-mono font-medium text-[var(--ds-text-muted)]">
                {cat.label}
                {labels ? ` · ${labels}` : ""}
              </span>
              <span
                className={`shrink-0 font-mono font-semibold ${
                  pts > 0
                    ? "text-[var(--primary)]"
                    : "text-[var(--ds-text-subtle)]"
                }`}
              >
                +{pts}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ds-surface-2)]">
              <div
                className="h-full rounded-full bg-[var(--primary)] transition-[width] duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
