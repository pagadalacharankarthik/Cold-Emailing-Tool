import { NextRequest, NextResponse } from "next/server";
import { scoreFounderAgainstProfile } from "@/lib/match";
import { FREE_DRAFT_LIMIT } from "@/lib/plans";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Founder, Startup, UserProfile } from "@/lib/types";
import { uuidSchema } from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    const parsedId = uuidSchema.safeParse(id);
    if (!parsedId.success) {
      return NextResponse.json(
        { error: "Invalid founder id." },
        { status: 400 }
      );
    }
    const founderId = parsedId.data;

    const { data: founderRow, error: founderError } = await supabase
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
      )
      .eq("id", founderId)
      .maybeSingle();

    if (founderError) {
      return NextResponse.json({ error: founderError.message }, { status: 500 });
    }

    if (!founderRow) {
      return NextResponse.json(
        { error: "Founder not found." },
        { status: 404 }
      );
    }

    const rawRow = founderRow as unknown as Founder & { startups: Startup };
    const startup = rawRow.startups;
    const founder: Founder = {
      id: rawRow.id,
      startup_id: rawRow.startup_id,
      name: rawRow.name,
      role: rawRow.role,
      education: rawRow.education,
      past_companies: rawRow.past_companies ?? [],
      interests: rawRow.interests ?? [],
      public_profile_url: rawRow.public_profile_url,
      email_guess: rawRow.email_guess,
      email_status: rawRow.email_status,
      source_url: rawRow.source_url,
    };

    const [
      { data: profileData, error: profileError },
      { data: outreachData, error: outreachError },
      { count: draftsUsed },
      { data: otherOutreachRows },
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, user_id, name, education, companies, skills, interests, city")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("outreach")
        .select("id, user_id, founder_id, subject, body, status, created_at, updated_at")
        .eq("user_id", user.id)
        .eq("founder_id", founderId)
        .maybeSingle(),
      supabase
        .from("outreach")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
      supabase
        .from("outreach")
        .select("founder_id, body")
        .eq("user_id", user.id)
        .neq("founder_id", founderId)
        .limit(10),
    ]);

    if (profileError) {
      return NextResponse.json({ error: profileError.message }, { status: 500 });
    }
    if (outreachError) {
      return NextResponse.json({ error: outreachError.message }, { status: 500 });
    }

    const profile = (profileData as UserProfile | null) ?? null;
    const match = profile
      ? scoreFounderAgainstProfile(profile, founder, startup)
      : null;

    const { data: planRow } = await supabase
      .from("profiles")
      .select("plan")
      .eq("user_id", user.id)
      .maybeSingle();

    return NextResponse.json({
      founder,
      startup,
      profile,
      match,
      outreach: outreachData ?? null,
      draftsUsed: draftsUsed ?? 0,
      draftLimit: FREE_DRAFT_LIMIT,
      currentPlan: planRow?.plan === "pro" ? "pro" : "free",
      otherDraftBodies: (otherOutreachRows ?? []).map((r) => String(r.body ?? "")),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to load founder profile.",
      },
      { status: 500 }
    );
  }
}
