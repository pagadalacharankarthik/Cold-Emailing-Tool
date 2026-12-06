import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const tourSchema = z.object({
  tour_completed: z.boolean().optional(),
  tour_step: z.number().int().min(0).max(10).optional(),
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

    const { data, error } = await supabase
      .from("profiles")
      .select("tour_completed, tour_step")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      // If 003_tour.sql hasn't been applied yet, return safe defaults
      return NextResponse.json({
        tour_completed: false,
        tour_step: 0,
        hasProfile: false,
      });
    }

    return NextResponse.json({
      tour_completed: Boolean(data?.tour_completed),
      tour_step: typeof data?.tour_step === "number" ? data.tour_step : 0,
      hasProfile: Boolean(data),
    });
  } catch {
    return NextResponse.json(
      { tour_completed: false, tour_step: 0, hasProfile: false },
      { status: 200 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const raw = await request.json();
    const parsed = tourSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid tour state." }, { status: 400 });
    }

    const updateFields: Record<string, unknown> = {};
    if (parsed.data.tour_completed !== undefined) {
      updateFields.tour_completed = parsed.data.tour_completed;
    }
    if (parsed.data.tour_step !== undefined) {
      updateFields.tour_step = parsed.data.tour_step;
    }

    if (Object.keys(updateFields).length > 0) {
      await supabase
        .from("profiles")
        .update(updateFields)
        .eq("user_id", user.id);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
