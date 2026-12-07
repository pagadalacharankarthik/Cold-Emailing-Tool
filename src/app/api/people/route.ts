import { NextResponse } from "next/server";
import {
  rankFoundersForProfile,
  type FounderWithStartupRow,
} from "@/lib/match";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserProfile } from "@/lib/types";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("id, user_id, name, education, companies, skills, interests, city")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError) {
      return NextResponse.json({ error: profileError.message }, { status: 500 });
    }

    if (!profileData) {
      return NextResponse.json({
        profile: null,
        matches: [],
        sectors: [],
        cities: [],
      });
    }

    const [{ data: foundersData, error: foundersError }, { data: outreachRows }] =
      await Promise.all([
        supabase.from("founders").select(
          `
        id,
        startup_id,
        name,
        role,
        education,
        past_companies,
        interests,
        public_profile_url,
        email_guess,
        email_status,
        source_url,
        startups!inner (
          id,
          name,
          domain,
          sector,
          stage,
          city,
          description,
          website,
          why_work_here,
          source_url
        )
      `
        ),
        supabase
          .from("outreach")
          .select("founder_id, status")
          .eq("user_id", user.id),
      ]);

    if (foundersError) {
      return NextResponse.json(
        { error: foundersError.message },
        { status: 500 }
      );
    }

    const emailedFounderIds = new Set(
      (outreachRows ?? [])
        .filter((r) => r.status && r.status !== "draft")
        .map((r) => String(r.founder_id))
    );

    const rows = ((foundersData ?? []) as unknown as FounderWithStartupRow[]).filter(
      (row) => !emailedFounderIds.has(String(row.id))
    );
    const matches = rankFoundersForProfile(profileData as UserProfile, rows);

    const sectors = Array.from(
      new Set(
        matches
          .map((m) => m.startup.sector)
          .filter((value) => Boolean(value && value.trim().length > 0))
      )
    ).sort((a, b) => a.localeCompare(b));

    const cities = Array.from(
      new Set(
        matches
          .map((m) => m.startup.city)
          .filter((value) => Boolean(value && value.trim().length > 0))
      )
    ).sort((a, b) => a.localeCompare(b));

    return NextResponse.json({
      profile: profileData,
      matches,
      sectors,
      cities,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to rank founders for your profile.",
      },
      { status: 500 }
    );
  }
}
