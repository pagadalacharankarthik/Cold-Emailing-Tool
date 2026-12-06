import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-[var(--ds-border)] bg-[var(--ds-surface-2)] text-[var(--ds-text-muted)]",
        accent:
          "border-violet-500/30 bg-violet-500/15 text-violet-300 [.ds-root[data-theme='light']_&]:text-violet-700",
        cyan: "border-cyan-500/30 bg-cyan-500/15 text-cyan-300 [.ds-root[data-theme='light']_&]:text-cyan-700",
        success:
          "border-emerald-500/30 bg-emerald-500/15 text-emerald-300 [.ds-root[data-theme='light']_&]:text-emerald-700",
        warning:
          "border-amber-500/30 bg-amber-500/15 text-amber-300 [.ds-root[data-theme='light']_&]:text-amber-700",
        danger:
          "border-red-500/30 bg-red-500/15 text-red-300 [.ds-root[data-theme='light']_&]:text-red-700",
        mono: "border-[var(--ds-border)] bg-[var(--ds-surface-1)] font-mono text-[11px] uppercase tracking-wider text-[var(--ds-text-muted)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
