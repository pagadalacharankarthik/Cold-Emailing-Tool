import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function sanitizeStringArray(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of input) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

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

    const { data, error } = await supabase
      .from("profiles")
      .select("id, user_id, name, education, companies, skills, interests, city")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ profile: data ?? null });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not load your profile.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const city = typeof body.city === "string" ? body.city.trim() : "";
    const education = sanitizeStringArray(body.education);
    const companies = sanitizeStringArray(body.companies);
    const skills = sanitizeStringArray(body.skills);
    const interests = sanitizeStringArray(body.interests);

    if (
      !name &&
      education.length === 0 &&
      companies.length === 0 &&
      skills.length === 0 &&
      interests.length === 0
    ) {
      return NextResponse.json(
        {
          error:
            "Add your name or at least one background detail (education, company, skill, or interest) before saving.",
        },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("profiles")
      .upsert(
        {
          user_id: user.id,
          name,
          education,
          companies,
          skills,
          interests,
          city,
        },
        { onConflict: "user_id" }
      )
      .select("id, user_id, name, education, companies, skills, interests, city")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ profile: data });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not save your profile.",
      },
      { status: 500 }
    );
  }
}
