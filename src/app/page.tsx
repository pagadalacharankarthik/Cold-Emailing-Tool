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

const FALLBACK_STATS: LandingData = {
  startupCount: 48,
  founderCount: 84,
  sectors: [
    "Fintech",
    "SaaS",
    "Developer Tools",
    "AI & ML",
    "HealthTech",
    "EdTech",
    "ClimateTech",
    "D2C & Commerce",
    "Logistics",
    "AgriTech",
  ],
  cities: [
    "Bengaluru",
    "Mumbai",
    "Delhi NCR",
    "Gurugram",
    "Hyderabad",
    "Pune",
    "Chennai",
  ],
};

async function getLandingStats(): Promise<LandingData> {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return FALLBACK_STATS;
    }

    const client = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? getSupabaseAdminClient()
      : await createSupabaseServerClient();

    const [{ data: startups }, { count: founderCount }] = await Promise.all([
      client.from("startups").select("sector, city"),
      client.from("founders").select("id", { count: "exact", head: true }),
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

    if (startupRows.length === 0 || (founderCount ?? 0) === 0) {
      return FALLBACK_STATS;
    }

    return {
      startupCount: startupRows.length,
      founderCount: founderCount ?? FALLBACK_STATS.founderCount,
      sectors: sectors.length > 0 ? sectors : FALLBACK_STATS.sectors,
      cities: cities.length > 0 ? cities : FALLBACK_STATS.cities,
    };
  } catch {
    return FALLBACK_STATS;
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
