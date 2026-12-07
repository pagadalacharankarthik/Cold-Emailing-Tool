import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";

export default function AuthenticatedAppLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg)] px-6 py-10">
          <div className="mx-auto max-w-6xl space-y-4">
            <div className="ds-skeleton h-12 rounded-2xl" />
            <div className="ds-skeleton h-64 rounded-2xl" />
          </div>
        </div>
      }
    >
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
