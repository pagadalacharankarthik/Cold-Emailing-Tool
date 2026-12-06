"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function HeaderNav() {
  const router = useRouter();
  const [isSignedIn, setIsSignedIn] = useState<boolean | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    let mounted = true;
    const supabase = createSupabaseBrowserClient();

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (mounted) setIsSignedIn(Boolean(user));
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) setIsSignedIn(Boolean(session?.user));
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    setIsSigningOut(true);
    setIsSignedIn(false);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  }

  if (isSignedIn === null) {
    return <div className="h-7 w-24" />;
  }

  if (!isSignedIn) {
    return (
      <nav className="flex items-center gap-4 text-xs sm:text-sm">
        <Link
          href="/login"
          className="rounded-lg bg-indigo-600 px-3.5 py-1.5 font-semibold text-white transition hover:bg-indigo-700"
        >
          Sign In
        </Link>
      </nav>
    );
  }

  return (
    <nav className="flex items-center gap-4 text-xs sm:text-sm">
      <Link
        href="/start"
        className="font-medium text-slate-600 transition hover:text-slate-900"
      >
        Background
      </Link>
      <Link
        href="/people"
        className="font-medium text-slate-600 transition hover:text-slate-900"
      >
        Find People
      </Link>
      <Link
        href="/tracker"
        className="font-medium text-slate-600 transition hover:text-slate-900"
      >
        Track Outreach
      </Link>
      <button
        type="button"
        disabled={isSigningOut}
        onClick={() => void handleLogout()}
        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
      >
        {isSigningOut ? "Logging out..." : "Log out"}
      </button>
    </nav>
  );
}
