"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Download, KeyRound, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ThemeToggleButton } from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ToastBanner } from "@/components/ui/toast";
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
    <AppShell>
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
      </div>
    </AppShell>
  );
}
