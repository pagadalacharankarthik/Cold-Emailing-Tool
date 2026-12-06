import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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
      { data: profile },
      { data: outreach },
      { data: statusHistory },
      { data: shortlist },
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("outreach").select("*").eq("user_id", user.id),
      supabase.from("status_history").select("*").eq("user_id", user.id),
      supabase.from("shortlist").select("*").eq("user_id", user.id),
    ]);

    return NextResponse.json({
      exportedAt: new Date().toISOString(),
      account: { id: user.id, email: user.email },
      profile: profile ?? null,
      outreach: outreach ?? [],
      status_history: statusHistory ?? [],
      shortlist: shortlist ?? [],
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to export account data." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    // Delete user-owned rows first, then delete the auth user via server-only admin client.
    await Promise.all([
      supabase.from("shortlist").delete().eq("user_id", user.id),
      supabase.from("status_history").delete().eq("user_id", user.id),
      supabase.from("outreach").delete().eq("user_id", user.id),
      supabase.from("profiles").delete().eq("user_id", user.id),
    ]);

    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const admin = getSupabaseAdminClient();
      const { error: deleteErr } = await admin.auth.admin.deleteUser(user.id);
      if (deleteErr) {
        return NextResponse.json({ error: deleteErr.message }, { status: 500 });
      }
    }

    await supabase.auth.signOut();

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete account." },
      { status: 500 }
    );
  }
}
