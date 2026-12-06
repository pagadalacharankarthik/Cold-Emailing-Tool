"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastVariant = "success" | "error" | "info";

interface ToastBannerProps {
  variant?: ToastVariant;
  title: string;
  description?: string;
  onClose?: () => void;
  className?: string;
}

const VARIANT_STYLES: Record<
  ToastVariant,
  { border: string; iconColor: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  success: {
    border: "border-emerald-500/35",
    iconColor: "text-emerald-400",
    Icon: CheckCircle2,
  },
  error: {
    border: "border-red-500/35",
    iconColor: "text-red-400",
    Icon: AlertCircle,
  },
  info: {
    border: "border-[var(--primary)]/35",
    iconColor: "text-[var(--primary)]",
    Icon: Info,
  },
};

export function ToastBanner({
  variant = "info",
  title,
  description,
  onClose,
  className,
}: ToastBannerProps) {
  const { border, iconColor, Icon } = VARIANT_STYLES[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "ds-glass animate-fade-up flex items-start gap-3 rounded-xl px-4 py-3 shadow-lg",
        border,
        className
      )}
    >
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", iconColor)} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[var(--ds-text)]">{title}</p>
        {description && (
          <p className="mt-0.5 text-xs text-[var(--ds-text-muted)]">{description}</p>
        )}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="rounded-lg p-1 text-[var(--ds-text-subtle)] transition hover:bg-[var(--ds-surface-2)] hover:text-[var(--ds-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
