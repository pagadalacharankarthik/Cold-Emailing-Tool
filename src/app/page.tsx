import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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
    <main className="mx-auto flex max-w-4xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24">
      <span className="animate-fade-up rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-100">
        Cold Outreach for Indian Startups
      </span>

      <h1 className="animate-fade-up-delay-1 mt-5 max-w-2xl text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
        Reach the right Indian startup founders with emails grounded in real
        overlaps.
      </h1>

      <p className="animate-fade-up-delay-2 mt-5 max-w-xl text-base leading-relaxed text-slate-600">
        Upload your CV, discover founders who share your colleges, past
        companies, or sector interests, write concise fact-based outreach, and
        track every reply in one place.
      </p>

      <div className="animate-fade-up-delay-3 mt-8">
        <Link
          href="/login"
          className="inline-flex items-center rounded-xl bg-indigo-600 px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 hover:shadow-md active:scale-[0.99]"
        >
          Get Started →
        </Link>
      </div>

      <div className="animate-fade-up-delay-3 mt-14 grid w-full gap-4 text-left sm:grid-cols-3">
        <div className="card-interactive rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold text-indigo-600 uppercase">
            1. Match on Real Facts
          </p>
          <p className="mt-1.5 text-sm text-slate-700">
            Rank founders by verified shared colleges, past companies, skills,
            and target sectors.
          </p>
        </div>

        <div className="card-interactive rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold text-indigo-600 uppercase">
            2. Draft Short Emails
          </p>
          <p className="mt-1.5 text-sm text-slate-700">
            Generate crisp, under-120-word drafts built strictly from true
            overlaps—never invented claims.
          </p>
        </div>

        <div className="card-interactive rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold text-indigo-600 uppercase">
            3. Track Every Follow-Up
          </p>
          <p className="mt-1.5 text-sm text-slate-700">
            Keep tabs on drafts, replies, meetings, and timely 5-day follow-up
            reminders.
          </p>
        </div>
      </div>
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-4xl px-4 py-20 sm:px-6">
          <div className="mx-auto h-64 max-w-xl animate-pulse rounded-2xl bg-white" />
        </main>
      }
    >
      <LandingGate />
    </Suspense>
  );
}
