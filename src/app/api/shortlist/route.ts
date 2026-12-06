import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { shortlistSchema, uuidSchema } from "@/lib/validation";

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
      .from("shortlist")
      .select("founder_id, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      founderIds: (data ?? []).map((row) => row.founder_id as string),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load shortlist." },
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

    const rawBody = await request.json();
    const parsed = shortlistSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid founder_id." },
        { status: 400 }
      );
    }
    const founderId = parsed.data.founder_id;

    const { error } = await supabase.from("shortlist").upsert(
      {
        user_id: user.id,
        founder_id: founderId,
      },
      { onConflict: "user_id,founder_id" }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, shortlisted: true, founderId });
  } catch {
    return NextResponse.json(
      { error: "Failed to save shortlist item." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const parsedId = uuidSchema.safeParse(
      request.nextUrl.searchParams.get("founder_id")
    );
    if (!parsedId.success) {
      return NextResponse.json(
        { error: "Valid founder_id is required." },
        { status: 400 }
      );
    }
    const founderId = parsedId.data;

    const { error } = await supabase
      .from("shortlist")
      .delete()
      .eq("user_id", user.id)
      .eq("founder_id", founderId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, shortlisted: false, founderId });
  } catch {
    return NextResponse.json(
      { error: "Failed to remove shortlist item." },
      { status: 500 }
    );
  }
}
