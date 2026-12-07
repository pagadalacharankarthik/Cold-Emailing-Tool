"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StepProgress } from "@/components/StepProgress";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ToastBanner } from "@/components/ui/toast";
import type { OutreachStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

interface OutreachItem {
  id: string;
  founder_id: string;
  subject: string;
  body: string;
  status: OutreachStatus;
  updated_at?: string;
  founders?: {
    id: string;
    name: string;
    role: string;
    startups?: {
      name: string;
      city: string;
      sector: string;
    } | null;
  } | null;
}

export default function EmailsIndexPage() {
  const [items, setItems] = useState<OutreachItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchDrafts = useCallback(async () => {
    const res = await fetch("/api/outreach");
    const json = (await res.json()) as {
      outreach?: OutreachItem[];
      error?: string;
    };
    if (!res.ok) {
      throw new Error(json.error ?? "Could not load your emails.");
    }
    return json.outreach ?? [];
  }, []);

  const loadDrafts = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const outreach = await fetchDrafts();
      setItems(outreach);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Network error while loading emails."
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchDrafts]);

  useEffect(() => {
    let cancelled = false;
    fetchDrafts()
      .then((outreach) => {
        if (!cancelled) setItems(outreach);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Network error while loading emails."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchDrafts]);

  return (
    <AppShell activeNav="emails" showSearch={false}>
      <div className="space-y-6">
        <StepProgress currentStep={4} />

        <div
          data-tour="email-header"
          className="animate-fade-up flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <Badge variant="mono">Step 4 · Email Composer</Badge>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--ds-text)]">
              Your Outreach Emails
            </h1>
            <p className="mt-1 text-sm text-[var(--ds-text-muted)]">
              Reopen any saved draft to edit and send, or pick a founder in Step
              2 to write a new email.
            </p>
          </div>
          <Link
            href="/people"
            className={cn(buttonVariants({ variant: "primary", size: "sm" }))}
          >
            Find Founders to Email
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {isLoading && (
          <div className="space-y-3" aria-busy="true">
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-24 rounded-2xl" />
            ))}
          </div>
        )}

        {!isLoading && errorMessage && (
          <div className="space-y-3">
            <ToastBanner
              variant="error"
              title="Could not load emails"
              description={errorMessage}
            />
            <button
              type="button"
              onClick={() => void loadDrafts()}
              className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}
            >
              Retry
            </button>
          </div>
        )}

        {!isLoading && !errorMessage && items.length === 0 && (
          <EmptyState
            icon={Mail}
            title="No drafts saved yet"
            description="Select a founder from your ranked matches to generate a short, fact-grounded cold email."
            actionLabel="Go to Step 2: Find Founders"
            actionHref="/people"
          />
        )}

        {!isLoading && !errorMessage && items.length > 0 && (
          <div className="animate-fade-up-delay-1 space-y-3">
            {items.map((item) => (
              <Card
                key={item.id}
                interactive
                className="flex flex-wrap items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-[var(--ds-text)]">
                      {item.founders?.name ?? "Founder"}
                    </h2>
                    {item.founders?.startups?.name && (
                      <span className="text-xs text-[var(--ds-text-muted)]">
                        · {item.founders.startups.name}
                      </span>
                    )}
                    <Badge variant="accent" className="capitalize">
                      {item.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="mt-1.5 truncate text-xs font-medium text-[var(--ds-text-muted)]">
                    {item.subject}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/people/${item.founder_id}`}
                    className={cn(
                      buttonVariants({ variant: "secondary", size: "sm" })
                    )}
                  >
                    View Profile
                  </Link>
                  <Link
                    href={`/email/${item.founder_id}`}
                    className={cn(
                      buttonVariants({ variant: "primary", size: "sm" })
                    )}
                  >
                    Open Composer
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
