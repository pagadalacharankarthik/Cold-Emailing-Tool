import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, ListChecks, Mail, Sparkles, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

async function LandingGate() {
  let isAuthenticated = false;
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    isAuthenticated = Boolean(user);
  } catch {
    // Render landing page if auth check is unavailable
  }

  if (isAuthenticated) {
    redirect("/start");
  }

  return (
    <div className="ds-root relative min-h-screen overflow-hidden">
      {/* Ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/4 h-[28rem] w-[28rem] rounded-full bg-violet-600/15 blur-[130px]" />
        <div className="absolute top-1/3 right-1/5 h-[22rem] w-[22rem] rounded-full bg-cyan-500/12 blur-[130px]" />
      </div>

      {/* Minimal public top bar */}
      <header className="relative z-10 border-b border-[var(--ds-border)] bg-[var(--ds-bg)]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-ring)]"
          >
            <span className="ds-gradient-primary flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-[0_6px_20px_-4px_rgba(124,58,237,0.6)]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-[var(--ds-text)]">
              FounderReach India
            </span>
          </Link>

          <Link
            href="/login"
            className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}
          >
            Sign In
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24">
        <Badge variant="mono" className="animate-fade-up">
          Cold Outreach for Indian Startups
        </Badge>

        <h1 className="animate-fade-up-delay-1 mt-6 max-w-3xl text-3xl font-bold tracking-tight text-[var(--ds-text)] sm:text-5xl">
          Reach the right Indian startup founders with emails grounded in{" "}
          <span className="ds-gradient-text">real overlaps</span>.
        </h1>

        <p className="animate-fade-up-delay-2 mt-5 max-w-xl text-base leading-relaxed text-[var(--ds-text-muted)]">
          Upload your CV, discover founders who share your colleges, past
          companies, or sector interests, write concise fact-based outreach, and
          track every reply in one place.
        </p>

        <div className="animate-fade-up-delay-3 mt-9">
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "primary", size: "lg" }),
              "px-8 text-base"
            )}
          >
            Get Started
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="animate-fade-up-delay-3 mt-16 grid w-full gap-4 text-left sm:grid-cols-3">
          <Card interactive>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-2)] text-violet-400">
              <Users className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="mt-3 font-mono text-[11px] font-medium tracking-wider text-violet-300 uppercase">
              01 · Match on Real Facts
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ds-text-muted)]">
              Rank founders by verified shared colleges, past companies, skills,
              and target sectors.
            </p>
          </Card>

          <Card interactive>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-2)] text-cyan-400">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="mt-3 font-mono text-[11px] font-medium tracking-wider text-cyan-300 uppercase">
              02 · Draft Short Emails
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ds-text-muted)]">
              Generate crisp, under-120-word drafts built strictly from true
              overlaps—never invented claims.
            </p>
          </Card>

          <Card interactive>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-2)] text-emerald-400">
              <ListChecks className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="mt-3 font-mono text-[11px] font-medium tracking-wider text-emerald-300 uppercase">
              03 · Track Follow-Ups
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ds-text-muted)]">
              Keep tabs on drafts, replies, meetings, and timely 5-day follow-up
              reminders.
            </p>
          </Card>
        </div>
      </main>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="ds-root min-h-screen px-4 py-20 sm:px-6">
          <div className="ds-skeleton mx-auto h-72 max-w-xl rounded-2xl border border-[var(--ds-border)]" />
        </div>
      }
    >
      <LandingGate />
    </Suspense>
  );
}
