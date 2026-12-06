import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim().toLowerCase();
  return (
    !trimmed ||
    trimmed === "you@gmail.com" ||
    trimmed === "your-16-char-app-password" ||
    trimmed.includes("your-")
  );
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
    const recipientEmail =
      typeof payload.recipient_email === "string"
        ? payload.recipient_email.trim().toLowerCase()
        : "";
    const confirmedSelfEmail =
      typeof payload.confirmed_self_email === "string"
        ? payload.confirmed_self_email.trim().toLowerCase()
        : "";
    const subject =
      typeof payload.subject === "string" ? payload.subject.trim() : "";
    const body = typeof payload.body === "string" ? payload.body.trim() : "";

    if (!founderId) {
      return NextResponse.json(
        { error: "founder_id is required." },
        { status: 400 }
      );
    }

    if (!EMAIL_REGEX.test(recipientEmail)) {
      return NextResponse.json(
        { error: "Enter a valid email address of your own for test sending." },
        { status: 400 }
      );
    }

    if (confirmedSelfEmail !== recipientEmail) {
      return NextResponse.json(
        {
          error:
            "Please confirm your own email address before sending. Sending to anyone else is blocked.",
        },
        { status: 403 }
      );
    }

    if (!subject || !body) {
      return NextResponse.json(
        { error: "Subject and body cannot be empty." },
        { status: 400 }
      );
    }

    // Hard rule: if TEST_RECIPIENT_EMAIL is configured, lock strictly to it.
    const envSelfEmail = process.env.TEST_RECIPIENT_EMAIL?.trim().toLowerCase();
    if (envSelfEmail && !isPlaceholder(envSelfEmail)) {
      if (recipientEmail !== envSelfEmail) {
        return NextResponse.json(
          {
            error: `Blocked: test previews can only be sent to your configured personal address (${envSelfEmail}). Other recipients are not allowed.`,
          },
          { status: 403 }
        );
      }
    }

    // Hard rule: NEVER allow emailing any founder email or startup domain in the database.
    const [{ data: founderEmails }, { data: startupDomains }, { data: targetFounder }] =
      await Promise.all([
        supabase.from("founders").select("email_guess"),
        supabase.from("startups").select("domain"),
        supabase
          .from("founders")
          .select("name, startups(name)")
          .eq("id", founderId)
          .maybeSingle(),
      ]);

    const blockedEmails = new Set(
      (founderEmails ?? [])
        .map((row) => String(row.email_guess ?? "").trim().toLowerCase())
        .filter(Boolean)
    );
    const blockedDomains = new Set(
      (startupDomains ?? [])
        .map((row) => String(row.domain ?? "").trim().toLowerCase())
        .filter(Boolean)
    );

    const recipientDomain = recipientEmail.split("@")[1] ?? "";
    if (blockedEmails.has(recipientEmail) || blockedDomains.has(recipientDomain)) {
      return NextResponse.json(
        {
          error:
            "Blocked: founder and startup email addresses cannot be emailed from this tool. Enter only your own personal email address.",
        },
        { status: 403 }
      );
    }

    const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
    const smtpPort = Number(process.env.SMTP_PORT?.trim() || "587");
    const smtpUser = process.env.SMTP_USER?.trim() ?? "";
    const smtpPass = (process.env.SMTP_PASS ?? "").replace(/\s+/g, "");

    if (isPlaceholder(smtpUser) || isPlaceholder(smtpPass)) {
      return NextResponse.json(
        {
          error:
            "Email preview sending is not configured on this server yet. Set SMTP_USER, SMTP_PASS (Gmail App Password), and TEST_RECIPIENT_EMAIL in your environment variables, or use Copy / Open in mail app above.",
        },
        { status: 400 }
      );
    }

    // Without TEST_RECIPIENT_EMAIL set, restrict test sends strictly to the sender's own address.
    if (
      (!envSelfEmail || isPlaceholder(envSelfEmail)) &&
      recipientEmail !== smtpUser.toLowerCase()
    ) {
      return NextResponse.json(
        {
          error: `Blocked: test previews can only be sent to your own email address (${smtpUser.toLowerCase()}).`,
        },
        { status: 403 }
      );
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const founderLabel =
      (targetFounder as { name?: string } | null)?.name ?? "Founder";

    await transporter.sendMail({
      from: smtpUser,
      to: recipientEmail,
      subject: `[TEST SEND · ${founderLabel}] ${subject}`,
      text: `--- TEST SEND TO YOURSELF (Real founder was NOT emailed) ---\nDraft preview for: ${founderLabel}\n\n${body}`,
    });

    const { data: outreachRow, error: outreachError } = await supabase
      .from("outreach")
      .upsert(
        {
          user_id: user.id,
          founder_id: founderId,
          subject,
          body,
          status: "sent",
        },
        { onConflict: "user_id,founder_id" }
      )
      .select("id, user_id, founder_id, subject, body, status, created_at, updated_at")
      .single();

    if (outreachError) {
      return NextResponse.json(
        {
          error: `Test email sent to ${recipientEmail}, but saving outreach status failed: ${outreachError.message}`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      sentTo: recipientEmail,
      outreach: outreachRow,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to send test email via SMTP.",
      },
      { status: 500 }
    );
  }
}
