"use client";

import * as React from "react";
import {
  ArrowRight,
  Inbox,
  Mail,
  Sparkles,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StepProgress } from "@/components/StepProgress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CommandSearchInput } from "@/components/ui/command-search";
import { EmptyState } from "@/components/ui/empty-state";
import { ScoreBar, ScoreRing } from "@/components/ui/score-indicator";
import { Skeleton } from "@/components/ui/skeleton";
import { ToastBanner } from "@/components/ui/toast";

export default function DesignSystemPage() {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [activeStep, setActiveStep] = React.useState<1 | 2 | 3 | 4 | 5>(2);
  const [showToast, setShowToast] = React.useState(true);

  return (
    <AppShell
      activeNav="people"
      userEmail="alex.sharma@iitb.ac.in"
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="space-y-8">
        {/* Hero / Header */}
        <section className="animate-fade-up flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="mono">Design System · v1</Badge>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-[var(--ds-text)] sm:text-3xl">
              Shell &amp; Component Foundation
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--ds-text-muted)]">
              Dark-first surfaces, subtle 1px borders, electric violet-to-cyan
              accents, monospace metadata labels, and accessible keyboard focus
              rings.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setActiveStep((prev) => ((prev % 5) + 1) as 1 | 2 | 3 | 4 | 5)
              }
            >
              Advance Step ({activeStep}/5)
            </Button>
            <Button variant="primary" size="sm">
              Primary Action
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </section>

        {/* 5-Step Progress */}
        <section className="animate-fade-up-delay-1 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
              01 · Stepper
            </h2>
            <span className="font-mono text-[11px] text-[var(--ds-text-subtle)]">
              Step {activeStep} active
            </span>
          </div>
          <StepProgress currentStep={activeStep} />
        </section>

        {/* Buttons & Badges */}
        <section className="animate-fade-up-delay-1 grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Buttons</CardTitle>
              <CardDescription>
                Gradient accent reserved strictly for primary actions.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3">
              <Button variant="primary">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Draft Email
              </Button>
              <Button variant="secondary">
                <Users className="h-4 w-4" aria-hidden="true" />
                View Matches
              </Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive" size="sm">
                Delete
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pill Badges</CardTitle>
              <CardDescription>
                Semantic status pills and monospace metadata tags.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-2.5">
              <Badge variant="accent">Shared College · IIT Bombay</Badge>
              <Badge variant="cyan">Sector · Developer Tools</Badge>
              <Badge variant="success">Verified MX</Badge>
              <Badge variant="warning">Follow-up Due</Badge>
              <Badge variant="danger">Blocked</Badge>
              <Badge variant="mono">SCORE 8/10</Badge>
              <Badge variant="default">Bengaluru</Badge>
            </CardContent>
          </Card>
        </section>

        {/* Glass Cards + Score Rings & Bars */}
        <section className="animate-fade-up-delay-2 space-y-3">
          <h2 className="font-mono text-xs font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
            02 · Glass Cards, Score Rings &amp; Bars
          </h2>
          <div className="grid gap-5 md:grid-cols-2">
            <Card interactive>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="mono">Fintech</Badge>
                    <Badge variant="default">Mumbai</Badge>
                  </div>
                  <h3 className="mt-2.5 text-lg font-semibold tracking-tight text-[var(--ds-text)]">
                    Aarav Mehta
                  </h3>
                  <p className="text-sm text-[var(--ds-text-muted)]">
                    Co-founder &amp; CTO at{" "}
                    <span className="text-[var(--ds-text)]">PayGrid</span>
                  </p>
                </div>
                <ScoreRing score={8} max={10} />
              </div>

              <div className="mt-4 space-y-3">
                <ScoreBar score={8} max={10} label="Background Overlap" />
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="accent">IIT Bombay (+3)</Badge>
                  <Badge variant="cyan">Razorpay (+3)</Badge>
                  <Badge variant="success">Fintech (+2)</Badge>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[var(--ds-border)] pt-4">
                <span className="font-mono text-xs text-[var(--ds-text-subtle)]">
                  aarav@paygrid.in
                </span>
                <Button variant="primary" size="sm">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Draft Outreach
                </Button>
              </div>
            </Card>

            <Card interactive>
              <CardHeader>
                <CardTitle>Command Search &amp; Skeletons</CardTitle>
                <CardDescription>
                  Keyboard-first search (Cmd/Ctrl+K) and shimmer loaders.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <CommandSearchInput
                  id="demo-command-search"
                  value={searchQuery}
                  onValueChange={setSearchQuery}
                  placeholder="Filter by founder, startup, city, or skill..."
                />
                <div className="space-y-2.5 rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <Skeleton className="h-4 w-36 rounded-md" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                  <Skeleton className="h-3 w-full rounded-md" />
                  <Skeleton className="h-3 w-2/3 rounded-md" />
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Toasts & Empty State */}
        <section className="animate-fade-up-delay-3 grid gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="font-mono text-xs font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
              03 · Toasts
            </h2>
            {showToast ? (
              <ToastBanner
                variant="success"
                title="Preview sent to alex.sharma@iitb.ac.in"
                description="Outreach draft saved and marked in your tracker."
                onClose={() => setShowToast(false)}
              />
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowToast(true)}
              >
                Show Success Toast
              </Button>
            )}
            <ToastBanner
              variant="info"
              title="5-day follow-up reminder"
              description="Neha Kapoor at StackPulse has not replied in 6 days."
            />
            <ToastBanner
              variant="error"
              title="SMTP credentials missing"
              description="Configure SMTP_USER and SMTP_PASS to send inbox previews."
            />
          </div>

          <div className="space-y-3">
            <h2 className="font-mono text-xs font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
              04 · Empty State
            </h2>
            <EmptyState
              icon={Inbox}
              title="No outreach drafts yet"
              description="Pick a matched founder from Step 2 to generate a concise, fact-grounded email and start tracking replies."
              actionLabel="Browse Matched Founders"
              actionHref="/people"
            />
          </div>
        </section>

        {/* Color Tokens Strip */}
        <section className="space-y-3 pb-4">
          <h2 className="font-mono text-xs font-semibold tracking-wider text-[var(--ds-text-subtle)] uppercase">
            05 · Surface &amp; Token Palette
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-bg)] p-3">
              <div className="h-7 w-full rounded-lg border border-[var(--ds-border)] bg-[var(--ds-bg)]" />
              <p className="mt-2 font-mono text-[11px] text-[var(--ds-text-muted)]">
                --ds-bg (#0A0B10)
              </p>
            </div>
            <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] p-3">
              <div className="h-7 w-full rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface-1)]" />
              <p className="mt-2 font-mono text-[11px] text-[var(--ds-text-muted)]">
                --ds-surface-1
              </p>
            </div>
            <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-2)] p-3">
              <div className="h-7 w-full rounded-lg border border-[var(--ds-border)] bg-[var(--ds-surface-2)]" />
              <p className="mt-2 font-mono text-[11px] text-[var(--ds-text-muted)]">
                --ds-surface-2
              </p>
            </div>
            <div className="rounded-xl border border-[var(--ds-border)] bg-[var(--ds-surface-1)] p-3">
              <div className="ds-gradient-primary h-7 w-full rounded-lg" />
              <p className="mt-2 font-mono text-[11px] text-[var(--ds-text-muted)]">
                violet → cyan accent
              </p>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
