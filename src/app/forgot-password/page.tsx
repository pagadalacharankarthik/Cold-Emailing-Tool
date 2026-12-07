"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ToastBanner } from "@/components/ui/toast";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage("Please enter your email address.");
      return;
    }

    setIsSending(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      setSent(true);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not send reset email."
      );
    } finally {
      setIsSending(false);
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
            Reset your password
          </h1>
          <p className="mt-1 text-xs text-[var(--ds-text-muted)]">
            Enter your account email and we will send you a password reset link.
          </p>

          {sent ? (
            <div className="mt-5 space-y-4">
              <ToastBanner
                variant="success"
                title={`If ${email.trim()} is registered, you will receive a reset link`}
                description="Check your inbox (and spam folder) and follow the link in the same browser to set a new password."
              />
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="reset-email"
                  className="block font-mono text-[11px] font-medium tracking-wider text-[var(--ds-text-muted)] uppercase"
                >
                  Email address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-3.5 py-2.5 text-sm text-[var(--ds-text)] placeholder:text-[var(--ds-text-subtle)] focus:border-[var(--ds-border-glow)] focus:ring-2 focus:ring-[var(--ds-ring)] focus:outline-none"
                />
              </div>

              {errorMessage && (
                <ToastBanner variant="error" title={errorMessage} />
              )}

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                disabled={isSending}
              >
                {isSending ? "Sending..." : "Send Reset Link"}
              </Button>

              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ds-text-muted)] hover:text-[var(--ds-text)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to Sign In
              </Link>
            </form>
          )}
        </Card>
      </main>
    </div>
  );
}
