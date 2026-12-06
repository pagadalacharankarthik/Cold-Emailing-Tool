"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { HeaderNav } from "./HeaderNav";

const DASHBOARD_PREFIXES = ["/start", "/people", "/email", "/tracker"];

function isDashboardRoute(pathname: string): boolean {
  return DASHBOARD_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function LegacyHeader() {
  const pathname = usePathname();
  if (pathname === "/design-system") {
    return null;
  }

  const showWorkspaceNav = isDashboardRoute(pathname);

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          href={showWorkspaceNav ? "/start" : "/"}
          className="flex items-center gap-2 text-sm font-semibold tracking-tight text-slate-900"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
            FR
          </span>
          <span>FounderReach India</span>
        </Link>

        {showWorkspaceNav ? (
          <Suspense fallback={<div className="h-7 w-24" />}>
            <HeaderNav />
          </Suspense>
        ) : pathname === "/" ? (
          <Link
            href="/login"
            className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 sm:text-sm"
          >
            Sign In
          </Link>
        ) : null}
      </div>
    </header>
  );
}
