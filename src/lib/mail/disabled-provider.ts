import type { MailMessage, MailProvider } from "./types";

export class DisabledMailProvider implements MailProvider {
  readonly name = "disabled";

  async send(_message: MailMessage): Promise<void> {
    void _message;
    throw new Error(
      "Test email sending is disabled by server configuration (MAIL_PROVIDER=disabled)."
    );
  }
}
