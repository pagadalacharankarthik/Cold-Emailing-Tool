"use client";

import * as React from "react";
import { Check, Copy, ExternalLink, Mail, X } from "lucide-react";

export const SUPPORT_NAME = "Pagadala Charan Karthik";
export const SUPPORT_EMAIL = "pagadalakarthik251@gmail.com";

export function ContactSupportModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const subject = encodeURIComponent("FounderReach India Support");
  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    SUPPORT_EMAIL
  )}&su=${subject}`;
  const outlookHref = `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(
    SUPPORT_EMAIL
  )}&subject=${subject}`;
  const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${subject}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Contact support"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-scale-in w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--primary)]">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
              Contact Support
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact support"
            className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
          Have a question, bug report, or feedback? Reach out directly:
        </p>

        <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5">
          <p className="font-display text-base font-semibold text-[var(--ink)]">
            {SUPPORT_NAME}
          </p>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="truncate font-mono text-xs font-medium text-[var(--primary)]">
              {SUPPORT_EMAIL}
            </span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--primary)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <a
            href={gmailHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2.5 text-xs font-semibold text-[var(--primary-ink)] transition hover:bg-[var(--primary-hover)]"
          >
            Open in Gmail
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <a
            href={outlookHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--primary)]"
          >
            Open in Outlook
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-3 text-center">
          <a
            href={mailtoHref}
            className="inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--ink)] hover:underline"
          >
            Or open in default mail app
          </a>
        </div>
      </div>
    </div>
  );
}

export function ProPlanContactModal({
  open,
  onClose,
  userEmail,
  userName,
}: {
  open: boolean;
  onClose: () => void;
  userEmail?: string | null;
  userName?: string | null;
}) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const subjectText = "Pro Plan Request — FounderReach India";
  const bodyText = [
    "Hi Pagadala Charan Karthik,",
    "",
    "I would like to upgrade to the FounderReach India Pro Plan (₹299/month introductory).",
    "",
    `Name: ${userName || "Not provided"}`,
    `Account Email: ${userEmail || "Not provided"}`,
    "",
    "Please let me know once Pro access is activated.",
  ].join("\n");

  const subject = encodeURIComponent(subjectText);
  const body = encodeURIComponent(bodyText);
  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    SUPPORT_EMAIL
  )}&su=${subject}&body=${body}`;
  const outlookHref = `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(
    SUPPORT_EMAIL
  )}&subject=${subject}&body=${body}`;
  const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Get Pro Plan"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-scale-in w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--primary)]">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
              Get Pro Plan (₹299/mo)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pro plan contact"
            className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
          Online payments are currently being worked on. Send an email with your
          pre-filled details below to get your Pro plan activated:
        </p>

        <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 text-xs">
          <p className="font-display text-sm font-semibold text-[var(--ink)]">
            {SUPPORT_NAME}
          </p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="truncate font-mono font-medium text-[var(--primary)]">
              {SUPPORT_EMAIL}
            </span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] transition hover:border-[var(--primary)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
          </div>
          {(userEmail || userName) && (
            <p className="mt-2 border-t border-[var(--border)] pt-2 text-[11px] text-[var(--muted)]">
              Your details ({userName ? `${userName} · ` : ""}
              {userEmail ?? ""}) will be pre-filled in the email.
            </p>
          )}
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <a
            href={gmailHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2.5 text-xs font-semibold text-[var(--primary-ink)] transition hover:bg-[var(--primary-hover)]"
          >
            Open in Gmail
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <a
            href={outlookHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--primary)]"
          >
            Open in Outlook
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-3 text-center">
          <a
            href={mailtoHref}
            className="inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--ink)] hover:underline"
          >
            Or open in default mail app
          </a>
        </div>
      </div>
    </div>
  );
}
