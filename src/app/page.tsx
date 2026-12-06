import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LandingPageClient } from "@/components/LandingPageClient";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface LandingData {
  startupCount: number;
  founderCount: number;
  sectors: string[];
  cities: string[];
}

async function getLandingStats(): Promise<LandingData> {
  try {
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.SUPABASE_SERVICE_ROLE_KEY
    ) {
      return { startupCount: 0, founderCount: 0, sectors: [], cities: [] };
    }

    const admin = getSupabaseAdminClient();
    const [{ data: startups }, { count: founderCount }] = await Promise.all([
      admin.from("startups").select("sector, city"),
      admin.from("founders").select("id", { count: "exact", head: true }),
    ]);

    const startupRows = startups ?? [];
    const sectors = Array.from(
      new Set(
        startupRows
          .map((s) => String(s.sector ?? "").trim())
          .filter(Boolean)
      )
    ).sort();

    const cities = Array.from(
      new Set(
        startupRows
          .map((s) => String(s.city ?? "").trim())
          .filter(Boolean)
      )
    ).sort();

    return {
      startupCount: startupRows.length,
      founderCount: founderCount ?? 0,
      sectors,
      cities,
    };
  } catch {
    return { startupCount: 0, founderCount: 0, sectors: [], cities: [] };
  }
}

async function LandingGate() {
  let isAuthenticated = false;
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    isAuthenticated = Boolean(user);
  } catch {
    // Render public landing page if auth check is unavailable
  }

  if (isAuthenticated) {
    redirect("/dashboard");
  }

  const stats = await getLandingStats();

  return <LandingPageClient stats={stats} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg)] px-4 py-20">
          <div className="ds-skeleton mx-auto h-80 max-w-4xl rounded-2xl border border-[var(--border)]" />
        </div>
      }
    >
      <LandingGate />
    </Suspense>
  );
}
