"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Check, Download, KeyRound, Sparkles, Trash2 } from "lucide-react";
import { ProPlanContactModal } from "@/components/ContactSupportModal";
import { ThemeToggleButton } from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScoreBar } from "@/components/ui/score-indicator";
import { ToastBanner } from "@/components/ui/toast";
import {
  FREE_DRAFT_LIMIT,
  PRO_MONTHLY_PRICE_INR,
  type WaitlistPlanId,
} from "@/lib/plans";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export default function SettingsPage() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isUpdatingPw, setIsUpdatingPw] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [currentPlan, setCurrentPlan] = useState<"Free" | "Pro">("Free");
  const [draftsUsed, setDraftsUsed] = useState(0);
  const [draftLimit, setDraftLimit] = useState(FREE_DRAFT_LIMIT);
  const [waitlistPlans, setWaitlistPlans] = useState<string[]>([]);
  const [planLoading, setPlanLoading] = useState(true);
  const [joiningPlan, setJoiningPlan] = useState<WaitlistPlanId | null>(null);
  const [waitlistMsg, setWaitlistMsg] = useState<string | null>(null);
  const [proModalOpen, setProModalOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const supabase = createSupabaseBrowserClient();
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!cancelled && data.user?.email) {
          setUserEmail(data.user.email);
        }
      })
      .catch(() => {});
    fetch("/api/waitlist")
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            currentPlan?: string;
            draftsUsed?: number;
            draftLimit?: number;
            waitlistPlans?: string[];
          } | null
        ) => {
          if (cancelled || !data) return;
          if (data.currentPlan === "Pro") setCurrentPlan("Pro");
          if (typeof data.draftsUsed === "number") setDraftsUsed(data.draftsUsed);
          if (typeof data.draftLimit === "number") setDraftLimit(data.draftLimit);
          if (Array.isArray(data.waitlistPlans)) {
            setWaitlistPlans(data.waitlistPlans);
          }
        }
      )
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setPlanLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleJoinWaitlist(plan: WaitlistPlanId) {
    setJoiningPlan(plan);
    setWaitlistMsg(null);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      if (res.ok) {
        setWaitlistPlans((prev) =>
          prev.includes(plan) ? prev : [...prev, plan]
        );
        setWaitlistMsg(
          plan === "pro"
            ? "Joined the Pro waitlist."
            : "Joined the Startup hiring waitlist."
        );
      }
    } finally {
      setJoiningPlan(null);
    }
  }

  async function handlePasswordUpdate(e: FormEvent) {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (newPassword.length < 8) {
      setPwError("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("Passwords do not match.");
      return;
    }

    setIsUpdatingPw(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        setPwError(error.message);
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setPwSuccess("Password updated.");
    } catch {
      setPwError("Could not update password.");
    } finally {
      setIsUpdatingPw(false);
    }
  }

  async function handleExport(format: "json" | "csv") {
    setExportError(null);
    setIsExporting(true);
    try {
      const res = await fetch("/api/account");
      const data = (await res.json()) as {
        profile?: Record<string, unknown> | null;
        outreach?: Array<Record<string, unknown>>;
        error?: string;
      };
      if (!res.ok) {
        setExportError(data.error ?? "Failed to export data.");
        return;
      }

      let content = "";
      let mime = "application/json";
      let filename = "founderreach-export.json";

      if (format === "json") {
        content = JSON.stringify(data, null, 2);
      } else {
        mime = "text/csv;charset=utf-8;";
        filename = "founderreach-outreach.csv";
        const rows = data.outreach ?? [];
        const header = ["id", "founder_id", "status", "subject", "notes", "updated_at"];
        const lines = rows.map((r) =>
          header
            .map((k) => `"${String(r[k] ?? "").replace(/"/g, '""')}"`)
            .join(",")
        );
        content = [header.join(","), ...lines].join("\n");
      }

      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setExportError("Network error while exporting data.");
    } finally {
      setIsExporting(false);
    }
  }

  async function handleDeleteAccount() {
    setDeleteError(null);
    setIsDeleting(true);
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setDeleteError(json.error ?? "Failed to delete account.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setDeleteError("Network error while deleting account.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="animate-fade-up">
          <Badge variant="mono">Account &amp; Preferences</Badge>
          <h1 className="font-display mt-2.5 text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
            Settings &amp;{" "}
            <em className="font-normal italic text-[var(--primary)]">
              your data
            </em>
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage your profile facts, theme, password, data export, or account
            deletion.
          </p>
        </div>

        {/* Plan & Usage Card */}
        <Card className="animate-fade-up-delay-1 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[var(--ink)]">Plan</h2>
            </div>
            <Badge variant={currentPlan === "Pro" ? "success" : "accent"}>
              {currentPlan === "Pro"
                ? "Current Plan: Pro"
                : "Current Plan: Free (₹0)"}
            </Badge>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--muted)]">Email drafts used</span>
              <span className="font-mono font-semibold text-[var(--ink)]">
                {planLoading
                  ? "..."
                  : currentPlan === "Pro"
                  ? `${draftsUsed} · Unlimited`
                  : `${draftsUsed} / ${draftLimit}`}
              </span>
            </div>
            {currentPlan !== "Pro" && (
              <ScoreBar
                score={Math.min(draftsUsed, draftLimit)}
                max={draftLimit}
                label="Free plan draft quota"
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3 text-xs">
            <div className="space-y-1">
              <p className="font-medium text-[var(--ink)]">
                {currentPlan === "Pro" ? "Pro Status" : "Waitlist Status"}
              </p>
              <p className="text-[var(--muted)]">
                {currentPlan === "Pro"
                  ? "Your Pro plan is active with unlimited drafts."
                  : waitlistPlans.length > 0
                  ? `Joined: ${waitlistPlans
                      .map((p) =>
                        p === "pro"
                          ? `Pro (₹${PRO_MONTHLY_PRICE_INR}/mo)`
                          : "Startup hiring plan"
                      )
                      .join(", ")}`
                  : "Not on any waitlist yet. Paid plans are not live yet."}
              </p>
            </div>

            {currentPlan !== "Pro" && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => setProModalOpen(true)}
                >
                  Get Pro Plan
                </Button>
                {waitlistPlans.includes("pro") ? (
                  <Badge variant="success">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    Pro waitlist joined
                  </Badge>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={joiningPlan === "pro"}
                    onClick={() => void handleJoinWaitlist("pro")}
                  >
                    {joiningPlan === "pro" ? "Joining..." : "Join Pro waitlist"}
                  </Button>
                )}

                {waitlistPlans.includes("startup") ? (
                  <Badge variant="success">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    Startup waitlist joined
                  </Badge>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={joiningPlan === "startup"}
                    onClick={() => void handleJoinWaitlist("startup")}
                  >
                    {joiningPlan === "startup"
                      ? "Joining..."
                      : "Join Startup waitlist"}
                  </Button>
                )}
              </div>
            )}
          </div>

          {waitlistMsg && <ToastBanner variant="success" title={waitlistMsg} />}
        </Card>

        {/* Profile & Theme */}
        <Card className="animate-fade-up-delay-1 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--ink)]">
              Background &amp; Appearance
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Edit your education, companies, skills, or switch between light
              and dark themes.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeToggleButton />
            <Link
              href="/start"
              className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}
            >
              Edit Profile Facts
            </Link>
          </div>
        </Card>

        {/* Change Password */}
        <Card className="animate-fade-up-delay-1">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--ink)]">
              Change Password
            </h2>
          </div>

          <form onSubmit={handlePasswordUpdate} className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-new-pw"
                  className="block font-mono text-[10px] font-medium tracking-wider text-[var(--muted)] uppercase"
                >
                  New password
                </label>
                <input
                  id="settings-new-pw"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="settings-confirm-pw"
                  className="block font-mono text-[10px] font-medium tracking-wider text-[var(--muted)] uppercase"
                >
                  Confirm password
                </label>
                <input
                  id="settings-confirm-pw"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>
            </div>

            {pwError && <ToastBanner variant="error" title={pwError} />}
            {pwSuccess && <ToastBanner variant="success" title={pwSuccess} />}

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isUpdatingPw}
            >
              {isUpdatingPw ? "Updating..." : "Update Password"}
            </Button>
          </form>
        </Card>

        {/* Export Data */}
        <Card className="animate-fade-up-delay-2">
          <h2 className="text-base font-semibold text-[var(--ink)]">
            Export Your Data
          </h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Download your profile facts, outreach drafts, status history, and
            shortlist anytime.
          </p>
          {exportError && (
            <ToastBanner variant="error" title={exportError} className="mt-3" />
          )}
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              disabled={isExporting}
              onClick={() => void handleExport("json")}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={isExporting}
              onClick={() => void handleExport("csv")}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </Button>
          </div>
        </Card>

        {/* Delete Account */}
        <Card className="animate-fade-up-delay-3 border-[var(--danger)]/35">
          <h2 className="text-base font-semibold text-[var(--danger)]">
            Delete Account &amp; Data
          </h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Permanently deletes your profile, outreach drafts, status history,
            shortlist, and login account. This cannot be undone.
          </p>
          {deleteError && (
            <ToastBanner variant="error" title={deleteError} className="mt-3" />
          )}

          {!confirmDeleteOpen ? (
            <Button
              variant="destructive"
              size="sm"
              className="mt-4"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete my account
            </Button>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-3">
              <span className="text-xs font-medium text-[var(--ink)]">
                Are you sure? All your data will be permanently deleted.
              </span>
              <Button
                variant="destructive"
                size="sm"
                disabled={isDeleting}
                onClick={() => void handleDeleteAccount()}
              >
                {isDeleting ? "Deleting..." : "Yes, delete permanently"}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmDeleteOpen(false)}
              >
                Cancel
              </Button>
            </div>
          )}
        </Card>
        <ProPlanContactModal
          open={proModalOpen}
          onClose={() => setProModalOpen(false)}
          userEmail={userEmail}
        />
      </div>
  );
}
