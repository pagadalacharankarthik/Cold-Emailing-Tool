import Link from "next/link";
import { ArrowLeft, Compass, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="ds-root relative flex min-h-screen flex-col">
      <header className="border-b border-[var(--ds-border)] bg-[var(--ds-bg)]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="ds-gradient-primary flex h-8 w-8 items-center justify-center rounded-xl text-white">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-[var(--ds-text)]">
              FounderReach India
            </span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <Card className="animate-fade-up p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--ds-border-strong)] bg-[var(--ds-surface-2)] text-cyan-400">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-4 font-mono text-xs font-semibold tracking-widest text-[var(--ds-text-subtle)] uppercase">
            404 · Not Found
          </p>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-[var(--ds-text)]">
            Page not found
          </h1>
          <p className="mt-2 text-sm text-[var(--ds-text-muted)]">
            The page you requested does not exist or has moved.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              href="/dashboard"
              className={cn(buttonVariants({ variant: "primary", size: "sm" }))}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Return to Dashboard
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
