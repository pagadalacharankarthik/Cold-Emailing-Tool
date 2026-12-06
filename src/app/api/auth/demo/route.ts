import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const demoEmail = process.env.DEMO_EMAIL?.trim();
    const demoPassword = process.env.DEMO_PASSWORD;

    if (!demoEmail || !demoPassword) {
      return NextResponse.json(
        {
          error:
            "Demo account is not configured on this server yet. Please sign up with your own email.",
        },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: demoEmail,
      password: demoPassword,
    });

    if (error || !data.user) {
      return NextResponse.json(
        {
          error:
            "Could not sign in to the demo account right now. Please sign up with your own email.",
        },
        { status: 401 }
      );
    }

    return NextResponse.json({ ok: true, email: data.user.email });
  } catch {
    return NextResponse.json(
      { error: "Network error while signing in to demo account." },
      { status: 500 }
    );
  }
}
