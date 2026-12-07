import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { FREE_DRAFT_LIMIT } from "@/lib/plans";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const waitlistSchema = z.object({
  plan: z.enum(["pro", "startup"]),
});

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

    const [
      { count: draftsUsed },
      { data: waitlistRows, error: waitlistError },
      { data: profilePlanRow },
    ] = await Promise.all([
      supabase
        .from("outreach")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
      supabase
        .from("plan_waitlist")
        .select("plan, created_at")
        .eq("user_id", user.id),
      supabase
        .from("profiles")
        .select("plan")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

    const waitlistPlans = waitlistError
      ? []
      : (waitlistRows ?? []).map((r) => String(r.plan));

    const isPro = profilePlanRow?.plan === "pro";

    return NextResponse.json({
      currentPlan: isPro ? "Pro" : "Free",
      draftLimit: FREE_DRAFT_LIMIT,
      draftsUsed: draftsUsed ?? 0,
      waitlistPlans,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load plan details." },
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
      return NextResponse.json(
        { error: "Please sign up or log in first to join the waitlist." },
        { status: 401 }
      );
    }

    const raw = await request.json();
    const parsed = waitlistSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid plan selected." },
        { status: 400 }
      );
    }

    const { plan } = parsed.data;
    const { error } = await supabase
      .from("plan_waitlist")
      .upsert(
        { user_id: user.id, plan },
        { onConflict: "user_id,plan", ignoreDuplicates: true }
      );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, plan });
  } catch {
    return NextResponse.json(
      { error: "Failed to join waitlist." },
      { status: 500 }
    );
  }
}
