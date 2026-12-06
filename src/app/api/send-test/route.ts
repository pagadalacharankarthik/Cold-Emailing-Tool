import { NextRequest, NextResponse } from "next/server";
import { getMailProvider } from "@/lib/mail";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sendTestSchema } from "@/lib/validation";

const USER_DAILY_LIMIT = 5;
const USER_COOLDOWN_SECONDS = 30;
const MAX_SUBJECT_LENGTH = 150;
const MAX_BODY_LENGTH = 2000;
const HEADER_INJECTION_REGEX = /(?:^|\s)(?:bcc|cc|to|from|reply-to|content-type|mime-version)\s*:/i;

function stripControlChars(input: string, allowNewlines: boolean): string {
  if (allowNewlines) {
    return input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
  }
  return input.replace(/[\x00-\x1F\x7F]/g, "");
}

function getGlobalDailyCap(): number {
  const parsed = Number(process.env.GLOBAL_DAILY_TEST_EMAIL_CAP ?? "100");
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 100;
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

    const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await supabase
      .from("email_send_log")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("sent_at", sinceIso);

    if (countError) {
      return NextResponse.json({ error: countError.message }, { status: 500 });
    }

    const usedToday = count ?? 0;
    const remainingToday = Math.max(0, USER_DAILY_LIMIT - usedToday);

    return NextResponse.json({
      remainingToday,
      dailyLimit: USER_DAILY_LIMIT,
      cooldownSeconds: USER_COOLDOWN_SECONDS,
      userEmail: user.email ?? null,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not load test email quota." },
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

    const sessionEmail = user.email?.trim().toLowerCase();
    if (!sessionEmail) {
      return NextResponse.json(
        { error: "Your account does not have an email address on file." },
        { status: 400 }
      );
    }

    // Ignore any client-supplied recipient, cc, or bcc — recipient is ALWAYS sessionEmail.
    const rawPayload = await request.json();
    const parsed = sendTestSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid email payload." },
        { status: 400 }
      );
    }

    const rawSubject = parsed.data.subject;
    const rawBody = parsed.data.body;
    const founderId = parsed.data.founder_id;

    if (/[\r\n]/.test(rawSubject)) {
      return NextResponse.json(
        { error: "Subject cannot contain line breaks." },
        { status: 400 }
      );
    }

    const subject = stripControlChars(rawSubject, false).trim();
    const body = stripControlChars(rawBody, true).trim();

    if (!subject || subject.length > MAX_SUBJECT_LENGTH) {
      return NextResponse.json(
        {
          error: `Subject must be between 1 and ${MAX_SUBJECT_LENGTH} characters.`,
        },
        { status: 400 }
      );
    }

    if (HEADER_INJECTION_REGEX.test(subject)) {
      return NextResponse.json(
        { error: "Subject contains disallowed email header syntax." },
        { status: 400 }
      );
    }

    if (!body || body.length > MAX_BODY_LENGTH) {
      return NextResponse.json(
        {
          error: `Email body must be between 1 and ${MAX_BODY_LENGTH} characters.`,
        },
        { status: 400 }
      );
    }

    // 1. Per-user rate limits (1 per 30s, 5 per 24h)
    const nowMs = Date.now();
    const since24hIso = new Date(nowMs - 24 * 60 * 60 * 1000).toISOString();

    const { data: recentLogs, error: logError } = await supabase
      .from("email_send_log")
      .select("sent_at")
      .eq("user_id", user.id)
      .gte("sent_at", since24hIso)
      .order("sent_at", { ascending: false });

    if (logError) {
      return NextResponse.json({ error: logError.message }, { status: 500 });
    }

    const logs = recentLogs ?? [];
    if (logs.length >= USER_DAILY_LIMIT) {
      return NextResponse.json(
        {
          error: `Daily limit reached (${USER_DAILY_LIMIT} test emails per 24 hours). Try again tomorrow.`,
          remainingToday: 0,
        },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }

    if (logs[0]?.sent_at) {
      const elapsedSeconds = Math.floor(
        (nowMs - new Date(logs[0].sent_at).getTime()) / 1000
      );
      if (elapsedSeconds < USER_COOLDOWN_SECONDS) {
        const waitSeconds = USER_COOLDOWN_SECONDS - elapsedSeconds;
        return NextResponse.json(
          {
            error: `Please wait ${waitSeconds}s before sending another test email.`,
            retryAfterSeconds: waitSeconds,
          },
          { status: 429, headers: { "Retry-After": String(waitSeconds) } }
        );
      }
    }

    // 2. Global daily cap check (server-side only via admin client if configured)
    const globalCap = getGlobalDailyCap();
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const admin = getSupabaseAdminClient();
      const { count: globalCount } = await admin
        .from("email_send_log")
        .select("id", { count: "exact", head: true })
        .gte("sent_at", since24hIso);
      if ((globalCount ?? 0) >= globalCap) {
        return NextResponse.json(
          {
            error:
              "Daily global test email capacity reached. Please use Copy or Open in mail app.",
          },
          { status: 429, headers: { "Retry-After": "3600" } }
        );
      }
    }

    // Hard security guard: recipient must strictly equal the authenticated session email.
    const recipient = sessionEmail;
    if (recipient !== sessionEmail) {
      throw new Error("Security guard: recipient must match session user email.");
    }

    let founderLabel = "Founder";
    if (founderId) {
      const { data: targetFounder } = await supabase
        .from("founders")
        .select("name")
        .eq("id", founderId)
        .maybeSingle();
      if (targetFounder?.name) {
        founderLabel = String(targetFounder.name);
      }
    }

    const footer =
      "This is a test email from FounderReach India, sent only to you. No email was sent to the founder.";

    const mailProvider = getMailProvider();
    await mailProvider.send({
      to: recipient,
      subject: `[Test · ${founderLabel}] ${subject}`,
      text: `${body}\n\n---\n${footer}`,
    });

    await supabase.from("email_send_log").insert({
      user_id: user.id,
    });

    const remainingToday = Math.max(0, USER_DAILY_LIMIT - (logs.length + 1));

    return NextResponse.json({
      ok: true,
      sentTo: recipient,
      remainingToday,
      dailyLimit: USER_DAILY_LIMIT,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to send test email.",
      },
      { status: 500 }
    );
  }
}
