import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase";

export async function GET() {
  try {
    if (
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
    ) {
      const admin = getSupabaseAdminClient();
      const { error } = await admin
        .from("startups")
        .select("id", { count: "exact", head: true });
      if (error) {
        return NextResponse.json(
          { ok: false, error: "Database check failed." },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Health check failed." },
      { status: 500 }
    );
  }
}
