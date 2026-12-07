"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { Check, Eye, EyeOff, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ToastBanner } from "@/components/ui/toast";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const GOOGLE_AUTH_ENABLED =
  process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";
const REQUIRE_EMAIL_CONFIRMATION =
  process.env.NEXT_PUBLIC_REQUIRE_EMAIL_CONFIRMATION === "true";

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Please try again.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please confirm your email address using the link sent to your inbox before signing in.";
  }
  if (
    lower.includes("user already registered") ||
    lower.includes("already been registered")
  ) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (
    lower.includes("invalid email") ||
    lower.includes("unable to validate email")
  ) {
    return "Please enter a valid email address.";
  }
  if (
    lower.includes("weak password") ||
    (lower.includes("password") && lower.includes("6"))
  ) {
    return "Password is too weak. Use at least 8 characters.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Email sending limit reached (Supabase's built-in mailer allows 2 emails/hour). Please wait ~1 hour or sign in with Google.";
  }
  if (lower.includes("fetch") || lower.includes("network")) {
    return "Network error. Check your internet connection and try again.";
  }
  return message;
}

function sanitizeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/start";
  }
  return raw;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNext(searchParams.get("next"));
  const urlError = searchParams.get("error");
  const isEmailVerified = searchParams.get("verified") === "1";

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showVerifiedDialog, setShowVerifiedDialog] = useState(isEmailVerified);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<
    string | null
  >(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(urlError);
  const [infoMessage, setInfoMessage] = useState<string | null>(
    isEmailVerified
      ? "Your email is verified! Sign in below to access your dashboard."
      : null
  );

  useEffect(() => {
    if (typeof window === "undefined" || !window.location.hash) return;
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    const hashErrCode = hashParams.get("error_code");
    const hashErrDesc = hashParams.get("error_description");
    const msg =
      hashErrCode === "otp_expired"
        ? "This email link expired or was already opened by an email security scanner. Please request a new reset or confirmation link."
        : hashErrDesc
        ? hashErrDesc.replace(/\+/g, " ")
        : null;
    if (!msg) return;
    const timer = window.setTimeout(() => setErrorMessage(msg), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage("Please enter your email address.");
      return;
    }
    if (mode === "signup" && password.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }
    if (mode === "signup" && password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }
    if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMessage(mapAuthError(error.message));
          return;
        }
        setIsRedirecting(true);
        router.push(nextPath);
        router.refresh();
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?source=signup&next=${encodeURIComponent(
            nextPath
          )}`,
        },
      });

      if (error) {
        setErrorMessage(mapAuthError(error.message));
        return;
      }

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setErrorMessage(
          "An account with this email already exists. Try signing in instead."
        );
        return;
      }

      if (data.session) {
        setIsRedirecting(true);
        router.push(nextPath);
        router.refresh();
        return;
      }

      if (!REQUIRE_EMAIL_CONFIRMATION && !data.session) {
        setInfoMessage(
          "Account created. Check your inbox (and spam folder) to confirm your email, then sign in."
        );
        setMode("signin");
        return;
      }

      setPendingConfirmationEmail(trimmedEmail);
      setResendCooldown(60);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? mapAuthError(err.message)
          : "Network error. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendConfirmation() {
    if (!pendingConfirmationEmail || resendCooldown > 0) return;
    setErrorMessage(null);
    setInfoMessage(null);
    setIsResending(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: pendingConfirmationEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?source=signup&next=${encodeURIComponent(
            nextPath
          )}`,
        },
      });
      if (error) {
        setErrorMessage(mapAuthError(error.message));
        return;
      }
      setResendCooldown(60);
      setInfoMessage(
        "Confirmation email resent. Check your inbox and spam folder."
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? mapAuthError(err.message)
          : "Network error while resending confirmation."
      );
    } finally {
      setIsResending(false);
    }
  }

  async function handleGoogleLogin() {
    setErrorMessage(null);
    setIsGoogleLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            nextPath
          )}`,
        },
      });
      if (error) {
        setErrorMessage(error.message);
        setIsGoogleLoading(false);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not start Google sign-in."
      );
      setIsGoogleLoading(false);
    }
  }

  return (
    <div className="ds-root relative flex min-h-screen flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/3 h-96 w-96 rounded-full bg-[#0F7B6C]/10 blur-[130px]" />
        <div className="absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-[#FF6B4A]/10 blur-[130px]" />
      </div>

      <header className="relative z-10 border-b border-[var(--ds-border)] bg-[var(--ds-bg)]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]"
          >
            <span className="ds-gradient-primary flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold tracking-tight text-white">
              FR
            </span>
            <span className="text-sm font-semibold tracking-tight text-[var(--ds-text)]">
              FounderReach India
            </span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        {showVerifiedDialog && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="email-verified-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
          >
            <Card className="animate-scale-in w-full max-w-sm border-emerald-500/35 p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                <Check className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2
                id="email-verified-title"
                className="mt-3 text-lg font-bold text-[var(--ds-text)]"
              >
                Email verified
              </h2>
              <p className="mt-1.5 text-sm text-[var(--ds-text-muted)]">
                Your email has been verified. Sign in with your email and
                password to access your dashboard.
              </p>
              <Button
                type="button"
                variant="primary"
                className="mt-5 w-full"
                onClick={() => {
                  setShowVerifiedDialog(false);
                  setMode("signin");
                }}
              >
                Continue to Sign In
              </Button>
            </Card>
          </div>
        )}

        <Card className="animate-fade-up p-6 sm:p-8">
          {pendingConfirmationEmail ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--ds-border-strong)] bg-[var(--ds-surface-2)] text-[var(--primary)]">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-[var(--ds-text)]">
                Check your inbox
              </h1>
              <p className="text-sm text-[var(--ds-text-muted)]">
                We sent a confirmation link to{" "}
                <span className="font-semibold text-[var(--ds-text)]">
                  {pendingConfirmationEmail}
                </span>
                . Click the link to verify your account.
              </p>
              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                Didn&apos;t see it? Check your spam or promotions folder—it can
                take up to a minute to arrive.
              </p>

              {errorMessage && (
                <ToastBanner variant="error" title={errorMessage} />
              )}
              {infoMessage && (
                <ToastBanner variant="success" title={infoMessage} />
              )}

              <Button
                type="button"
                variant="primary"
                className="w-full"
                disabled={isResending || resendCooldown > 0}
                onClick={handleResendConfirmation}
              >
                {isResending
                  ? "Resending..."
                  : resendCooldown > 0
                  ? `Resend email (${resendCooldown}s)`
                  : "Resend confirmation email"}
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => {
                  setPendingConfirmationEmail(null);
                  setMode("signin");
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
              >
                Back to Sign In
              </Button>
            </div>
          ) : (
            <>
              <div className="text-center">
                <h1 className="text-xl font-bold tracking-tight text-[var(--ds-text)]">
                  {mode === "signin"
                    ? "Sign in to your account"
                    : "Create your account"}
                </h1>
                <p className="mt-1 text-xs text-[var(--ds-text-muted)]">
                  {mode === "signin"
                    ? "Continue finding founders and tracking your outreach."
                    : "Start matching with Indian startup founders in minutes."}
                </p>
              </div>

              <div className="mt-6 grid grid-cols-2 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setErrorMessage(null);
                    setInfoMessage(null);
                  }}
                  className={`rounded-lg py-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)] ${
                    mode === "signin"
                      ? "bg-[var(--ds-surface-2)] text-[var(--ds-text)] shadow-xs"
                      : "text-[var(--ds-text-muted)] hover:text-[var(--ds-text)]"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setErrorMessage(null);
                    setInfoMessage(null);
                  }}
                  className={`rounded-lg py-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)] ${
                    mode === "signup"
                      ? "bg-[var(--ds-surface-2)] text-[var(--ds-text)] shadow-xs"
                      : "text-[var(--ds-text-muted)] hover:text-[var(--ds-text)]"
                  }`}
                >
                  Sign Up
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="auth-email"
                    className="block font-mono text-[11px] font-medium tracking-wider text-[var(--ds-text-muted)] uppercase"
                  >
                    Email address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] px-3.5 py-2.5 text-sm text-[var(--ds-text)] placeholder:text-[var(--ds-text-subtle)] focus:border-[var(--ds-border-glow)] focus:ring-2 focus:ring-[var(--ds-ring)] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="auth-password"
                      className="block font-mono text-[11px] font-medium tracking-wider text-[var(--ds-text-muted)] uppercase"
                    >
                      Password
                    </label>
                    {mode === "signin" && (
                      <Link
                        href="/forgot-password"
                        className="text-xs font-medium text-[var(--primary)] hover:underline"
                      >
                        Forgot password?
                      </Link>
                    )}
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={
                        mode === "signin" ? "current-password" : "new-password"
                      }
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder={
                        mode === "signup"
                          ? "At least 8 characters"
                          : "Your password"
                      }
                      className="w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] py-2.5 pr-10 pl-3.5 text-sm text-[var(--ds-text)] placeholder:text-[var(--ds-text-subtle)] focus:border-[var(--ds-border-glow)] focus:ring-2 focus:ring-[var(--ds-ring)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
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

                {mode === "signup" && (
                  <div>
                    <label
                      htmlFor="auth-confirm-password"
                      className="block font-mono text-[11px] font-medium tracking-wider text-[var(--ds-text-muted)] uppercase"
                    >
                      Confirm Password
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="auth-confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        value={confirmPassword}
                        onChange={(event) =>
                          setConfirmPassword(event.target.value)
                        }
                        placeholder="Re-enter your password"
                        className="w-full rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] py-2.5 pr-10 pl-3.5 text-sm text-[var(--ds-text)] placeholder:text-[var(--ds-text-subtle)] focus:border-[var(--ds-border-glow)] focus:ring-2 focus:ring-[var(--ds-ring)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword((prev) => !prev)
                        }
                        aria-label={
                          showConfirmPassword
                            ? "Hide confirm password"
                            : "Show confirm password"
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
                )}

                {errorMessage && (
                  <ToastBanner variant="error" title={errorMessage} />
                )}
                {infoMessage && (
                  <ToastBanner variant="success" title={infoMessage} />
                )}

                {isRedirecting && (
                  <ToastBanner
                    variant="info"
                    title="Signed in! Loading your workspace..."
                  />
                )}

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full"
                  disabled={isSubmitting || isRedirecting}
                >
                  {isRedirecting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Opening workspace...
                    </>
                  ) : isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      {mode === "signin" ? "Signing in..." : "Creating account..."}
                    </>
                  ) : mode === "signin" ? (
                    "Sign In"
                  ) : (
                    "Create Account"
                  )}
                </Button>

                {mode === "signup" && (
                  <p className="text-center text-[11px] leading-relaxed text-[var(--ds-text-muted)]">
                    By creating an account, you agree to our{" "}
                    <Link
                      href="/terms"
                      className="font-medium text-[var(--primary)] hover:underline"
                    >
                      Terms of Use
                    </Link>{" "}
                    and{" "}
                    <Link
                      href="/privacy"
                      className="font-medium text-[var(--primary)] hover:underline"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </p>
                )}
              </form>

              {GOOGLE_AUTH_ENABLED && (
                <div className="mt-5">
                  <div className="relative flex items-center py-2">
                    <div className="grow border-t border-[var(--ds-border)]" />
                    <span className="mx-3 font-mono text-[10px] font-medium text-[var(--ds-text-subtle)] uppercase">
                      or
                    </span>
                    <div className="grow border-t border-[var(--ds-border)]" />
                  </div>

                  <Button
                    type="button"
                    variant="secondary"
                    className="mt-2 w-full"
                    disabled={isGoogleLoading}
                    onClick={handleGoogleLogin}
                  >
                    {isGoogleLoading ? "Redirecting..." : "Continue with Google"}
                  </Button>
                </div>
              )}
            </>
          )}
        </Card>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="ds-root flex min-h-screen items-center justify-center px-4 py-12">
          <div className="ds-skeleton h-96 w-full max-w-md rounded-2xl border border-[var(--ds-border)]" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
