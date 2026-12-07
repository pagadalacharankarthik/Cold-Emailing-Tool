"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { EmailOtpType } from "@supabase/supabase-js";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ToastBanner } from "@/components/ui/toast";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isVerifyingToken, setIsVerifyingToken] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function verifyIncomingToken() {
      try {
        const supabase = createSupabaseBrowserClient();
        const params = new URLSearchParams(window.location.search);
        const urlErr = params.get("error");
        const code = params.get("code");
        const tokenHash = params.get("token_hash");
        const type = params.get("type") as EmailOtpType | null;

        if (urlErr && !cancelled) {
          setErrorMessage(urlErr);
        }

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (!cancelled && error) {
            setErrorMessage(
              "Reset link expired or already used. Please request a new reset link."
            );
          }
        } else if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type,
          });
          if (!cancelled && error) {
            setErrorMessage(
              "Reset link expired or already used. Please request a new reset link."
            );
          }
        }
      } catch {
        // Ignore and allow form render if session already established
      } finally {
        if (!cancelled) setIsVerifyingToken(false);
      }
    }
    void verifyIncomingToken();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage(null);

    if (password.length < 8) {
      setErrorMessage("New password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsUpdating(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      setUpdated(true);
      router.refresh();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not update password."
      );
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <div className="ds-root relative flex min-h-screen flex-col">
      <header className="border-b border-[var(--ds-border)] bg-[var(--ds-bg)]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="ds-gradient-primary flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold tracking-tight text-white">
              FR
            </span>
            <span className="text-sm font-semibold tracking-tight text-[var(--ds-text)]">
              FounderReach India
            </span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <Card className="animate-fade-up p-6 sm:p-8">
          <h1 className="text-xl font-bold tracking-tight text-[var(--ds-text)]">
            Set a new password
          </h1>
          <p className="mt-1 text-xs text-[var(--ds-text-muted)]">
            Choose a strong password for your account.
          </p>

          {updated ? (
            <div className="mt-5 space-y-4">
              <ToastBanner
                variant="success"
                title="Your password has been updated"
              />
              <Link
                href="/start"
                className={cn(buttonVariants({ variant: "primary", size: "sm" }))}
              >
                Continue to App
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="new-password"
                  className="block font-mono text-[11px] font-medium tracking-wider text-[var(--ds-text-muted)] uppercase"
                >
                  New password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] py-2.5 pr-10 pl-3.5 text-sm text-[var(--ds-text)] placeholder:text-[var(--ds-text-subtle)] focus:border-[var(--ds-border-glow)] focus:ring-2 focus:ring-[var(--ds-ring)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-[var(--ds-text-subtle)] transition hover:text-[var(--ds-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="block font-mono text-[11px] font-medium tracking-wider text-[var(--ds-text-muted)] uppercase"
                >
                  Confirm new password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] py-2.5 pr-10 pl-3.5 text-sm text-[var(--ds-text)] placeholder:text-[var(--ds-text-subtle)] focus:border-[var(--ds-border-glow)] focus:ring-2 focus:ring-[var(--ds-ring)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-[var(--ds-text-subtle)] transition hover:text-[var(--ds-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {errorMessage && (
                <div className="space-y-2">
                  <ToastBanner variant="error" title={errorMessage} />
                  <Link
                    href="/forgot-password"
                    className="inline-block text-xs font-semibold text-[var(--primary)] hover:underline"
                  >
                    Request a new reset link →
                  </Link>
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                disabled={isUpdating || isVerifyingToken}
              >
                {isVerifyingToken
                  ? "Verifying reset link..."
                  : isUpdating
                  ? "Updating..."
                  : "Update Password"}
              </Button>
            </form>
          )}
        </Card>
      </main>
    </div>
  );
}
