import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { OutreachStatus } from "@/lib/types";

const VALID_STATUSES = new Set<OutreachStatus>([
  "draft",
  "sent",
  "replied",
  "no_reply",
  "meeting",
]);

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
      .from("outreach")
      .select(
        `
        id,
        user_id,
        founder_id,
        subject,
        body,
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
      .order("updated_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ outreach: data ?? [] });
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

    const payload = (await request.json()) as Record<string, unknown>;
    const founderId =
      typeof payload.founder_id === "string" ? payload.founder_id.trim() : "";
    const subject =
      typeof payload.subject === "string" ? payload.subject.trim() : "";
    const body = typeof payload.body === "string" ? payload.body.trim() : "";
    const rawStatus =
      typeof payload.status === "string" ? payload.status.trim() : "draft";

    if (!founderId) {
      return NextResponse.json(
        { error: "founder_id is required." },
        { status: 400 }
      );
    }

    if (!VALID_STATUSES.has(rawStatus as OutreachStatus)) {
      return NextResponse.json(
        { error: `Invalid outreach status: ${rawStatus}` },
        { status: 400 }
      );
    }

    if (!subject || !body) {
      return NextResponse.json(
        { error: "Subject and email body cannot be empty." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("outreach")
      .upsert(
        {
          user_id: user.id,
          founder_id: founderId,
          subject,
          body,
          status: rawStatus,
        },
        { onConflict: "user_id,founder_id" }
      )
      .select("id, user_id, founder_id, subject, body, status, created_at, updated_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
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

    const payload = (await request.json()) as Record<string, unknown>;
    const id = typeof payload.id === "string" ? payload.id.trim() : "";
    const rawStatus =
      typeof payload.status === "string" ? payload.status.trim() : "";

    if (!id) {
      return NextResponse.json(
        { error: "id is required." },
        { status: 400 }
      );
    }

    if (!VALID_STATUSES.has(rawStatus as OutreachStatus)) {
      return NextResponse.json(
        { error: `Invalid outreach status: ${rawStatus}` },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("outreach")
      .update({ status: rawStatus })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id, user_id, founder_id, subject, body, status, created_at, updated_at")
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

    return NextResponse.json({ outreach: data });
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

    const id = request.nextUrl.searchParams.get("id")?.trim();

    if (!id) {
      return NextResponse.json(
        { error: "id query parameter is required." },
        { status: 400 }
      );
    }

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
