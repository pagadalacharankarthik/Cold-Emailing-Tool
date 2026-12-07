import type { EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function sanitizeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/start";
  }
  return raw;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const source = searchParams.get("source") ?? type;
  const next = sanitizeNext(searchParams.get("next"));

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (source === "signup") {
        await supabase.auth.signOut();
        return NextResponse.redirect(
          `${origin}/login?verified=1&next=${encodeURIComponent(next)}`
        );
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
    if (next === "/reset-password") {
      return NextResponse.redirect(
        `${origin}/reset-password?error=${encodeURIComponent(
          "Reset link expired, already used, or opened in a different browser. Please request a new reset link."
        )}`
      );
    }
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        "Reset or confirmation link expired, already used, or opened in a different browser. Please request a new link."
      )}`
    );
  }

  if (tokenHash && type) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        "Reset or confirmation link expired or already used. Please request a new link."
      )}`
    );
  }

  return NextResponse.redirect(`${origin}/login`);
}
