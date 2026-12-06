import { NextRequest, NextResponse } from "next/server";
import {
  rankFoundersForProfile,
  type FounderWithStartupRow,
} from "@/lib/match";
import { getSupabaseAdminClient } from "@/lib/supabase";
import type { UserProfile } from "@/lib/types";

export async function GET(request: NextRequest) {
  try {
    const sessionId = request.nextUrl.searchParams.get("session_id")?.trim();
    if (!sessionId) {
      return NextResponse.json(
        { error: "Missing session_id query parameter." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdminClient();

    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("id, session_id, name, education, companies, skills, interests, city")
      .eq("session_id", sessionId)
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

    const { data: foundersData, error: foundersError } = await supabase
      .from("founders")
      .select(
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
      );

    if (foundersError) {
      return NextResponse.json(
        { error: foundersError.message },
        { status: 500 }
      );
    }

    const rows = (foundersData ?? []) as unknown as FounderWithStartupRow[];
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
