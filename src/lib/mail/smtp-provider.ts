import nodemailer from "nodemailer";
import type { MailMessage, MailProvider } from "./types";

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

function isTransientSmtpError(err: unknown): boolean {
  const msg =
    err instanceof Error ? `${err.name} ${err.message}`.toUpperCase() : "";
  return (
    msg.includes("ETIMEDOUT") ||
    msg.includes("ECONNRESET") ||
    msg.includes("ECONNREFUSED") ||
    msg.includes("EAI_AGAIN") ||
    msg.includes("ESOCKET")
  );
}

export class SmtpProvider implements MailProvider {
  readonly name = "smtp";

  async send(message: MailMessage): Promise<void> {
    const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
    const smtpPort = Number(process.env.SMTP_PORT?.trim() || "587");
    const smtpUser = process.env.SMTP_USER?.trim() ?? "";
    const smtpPass = (process.env.SMTP_PASS ?? "").replace(/\s+/g, "");
    const mailFrom = process.env.MAIL_FROM?.trim() || smtpUser;

    if (isPlaceholder(smtpUser) || isPlaceholder(smtpPass)) {
      throw new Error(
        "SMTP is not configured on this server. Set SMTP_USER and SMTP_PASS in environment variables."
      );
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    try {
      await transporter.sendMail({
        from: mailFrom,
        to: message.to,
        subject: message.subject,
        text: message.text,
      });
    } catch (err) {
      if (isTransientSmtpError(err)) {
        // Retry once on transient network/socket errors
        await transporter.sendMail({
          from: mailFrom,
          to: message.to,
          subject: message.subject,
          text: message.text,
        });
        return;
      }
      throw err;
    }
  }
}
