import { DisabledMailProvider } from "./disabled-provider";
import { SmtpProvider } from "./smtp-provider";
import type { MailProvider } from "./types";

export function getMailProvider(): MailProvider {
  const selected = (process.env.MAIL_PROVIDER ?? "smtp").trim().toLowerCase();
  if (selected === "disabled" || selected === "none") {
    return new DisabledMailProvider();
  }
  return new SmtpProvider();
}

export type { MailMessage, MailProvider } from "./types";
