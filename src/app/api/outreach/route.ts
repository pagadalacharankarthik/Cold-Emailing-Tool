import { NextRequest, NextResponse } from "next/server";
import { canCreateOutreachDraft, FREE_DRAFT_LIMIT } from "@/lib/plans";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  outreachPatchSchema,
  outreachPostSchema,
  uuidSchema,
} from "@/lib/validation";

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

    const [{ data, error }, { data: historyRows }] = await Promise.all([
      supabase
        .from("outreach")
        .select(
          `
        id,
        user_id,
        founder_id,
        subject,
        body,
        notes,
        status,
        created_at,
        updated_at,
        founders (
          id,
          name,
          role,
          startup_id,
          startups (
            id,
            name,
            sector,
            city
          )
        )
      `
        )
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false }),
      supabase
        .from("status_history")
        .select("id, outreach_id, from_status, to_status, changed_at")
        .eq("user_id", user.id)
        .order("changed_at", { ascending: false }),
    ]);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const historyByOutreach = new Map<
      string,
      Array<{
        id: string;
        from_status: string | null;
        to_status: string;
        changed_at: string;
      }>
    >();

    for (const h of historyRows ?? []) {
      const key = String(h.outreach_id);
      const list = historyByOutreach.get(key) ?? [];
      list.push({
        id: String(h.id),
        from_status: h.from_status ? String(h.from_status) : null,
        to_status: String(h.to_status),
        changed_at: String(h.changed_at),
      });
      historyByOutreach.set(key, list);
    }

    const enriched = (data ?? []).map((row) => ({
      ...row,
      history: historyByOutreach.get(String(row.id)) ?? [],
    }));

    return NextResponse.json({ outreach: enriched });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to load outreach records.",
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

    const rawPayload = await request.json();
    const parsed = outreachPostSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid outreach payload.",
        },
        { status: 400 }
      );
    }

    const { founder_id: founderId, subject, body, status: rawStatus, notes } =
      parsed.data;

    const { data: existing } = await supabase
      .from("outreach")
      .select("id, status")
      .eq("user_id", user.id)
      .eq("founder_id", founderId)
      .maybeSingle();

    if (!existing) {
      const [{ count, error: countError }, { data: profilePlanRow }] =
        await Promise.all([
          supabase
            .from("outreach")
            .select("id", { count: "exact", head: true })
            .eq("user_id", user.id),
          supabase
            .from("profiles")
            .select("plan")
            .eq("user_id", user.id)
            .maybeSingle(),
        ]);

      if (countError) {
        return NextResponse.json(
          { error: countError.message },
          { status: 500 }
        );
      }

      const isPro = profilePlanRow?.plan === "pro";
      const used = count ?? 0;
      if (!isPro && !canCreateOutreachDraft(used, false, FREE_DRAFT_LIMIT)) {
        return NextResponse.json(
          {
            error: `Free plan limit reached (${FREE_DRAFT_LIMIT} email drafts). Join the Pro waitlist to unlock unlimited drafts.`,
            code: "FREE_PLAN_LIMIT_REACHED",
            limit: FREE_DRAFT_LIMIT,
            used,
          },
          { status: 403 }
        );
      }
    }

    const upsertRow: Record<string, unknown> = {
      user_id: user.id,
      founder_id: founderId,
      subject,
      body,
      status: rawStatus,
    };
    if (notes !== undefined) {
      upsertRow.notes = notes;
    }

    const { data, error } = await supabase
      .from("outreach")
      .upsert(upsertRow, { onConflict: "user_id,founder_id" })
      .select(
        "id, user_id, founder_id, subject, body, notes, status, created_at, updated_at"
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!existing || existing.status !== rawStatus) {
      await supabase.from("status_history").insert({
        user_id: user.id,
        outreach_id: data.id,
        from_status: existing?.status ?? null,
        to_status: rawStatus,
      });
    }

    return NextResponse.json({ outreach: data });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to save outreach record.",
      },
      { status: 500 }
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

    const rawPayload = await request.json();
    const parsed = outreachPatchSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid update payload.",
        },
        { status: 400 }
      );
    }
    const { id, status: rawStatus, notes } = parsed.data;

    const { data: existing } = await supabase
      .from("outreach")
      .select("id, status")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json(
        { error: "Outreach record not found." },
        { status: 404 }
      );
    }

    const updateFields: Record<string, unknown> = {};
    if (rawStatus !== undefined) updateFields.status = rawStatus;
    if (notes !== undefined) updateFields.notes = notes;

    const { data, error } = await supabase
      .from("outreach")
      .update(updateFields)
      .eq("id", id)
      .eq("user_id", user.id)
      .select(
        "id, user_id, founder_id, subject, body, notes, status, created_at, updated_at"
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (rawStatus !== undefined && existing.status !== rawStatus) {
      await supabase.from("status_history").insert({
        user_id: user.id,
        outreach_id: data.id,
        from_status: existing.status,
        to_status: rawStatus,
      });
    }

    const { data: historyRows } = await supabase
      .from("status_history")
      .select("id, from_status, to_status, changed_at")
      .eq("outreach_id", data.id)
      .eq("user_id", user.id)
      .order("changed_at", { ascending: false });

    return NextResponse.json({
      outreach: { ...data, history: historyRows ?? [] },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to update outreach status.",
      },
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
      request.nextUrl.searchParams.get("id")
    );
    if (!parsedId.success) {
      return NextResponse.json(
        { error: "Valid id query parameter is required." },
        { status: 400 }
      );
    }
    const id = parsedId.data;

    const { data, error } = await supabase
      .from("outreach")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json(
        { error: "Outreach record not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ deletedId: data.id });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to remove outreach record.",
      },
      { status: 500 }
    );
  }
}
