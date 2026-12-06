# Founder Email Verification Sample (10 Founders)

Generated deterministically by `scripts/email_check.ts` without sending any email.

## Method
1. Load 10 founders across 10 distinct startup domains from Supabase.
2. Generate 4 pattern guesses per founder (`first@`, `first.last@`, `flast@`, `first.l@`).
3. Query DNS `MX` records via Node's `node:dns/promises`.
4. Attempt a read-only TCP port 25 `EHLO` -> `MAIL FROM:<>` -> `RCPT TO:<nonexistent@domain>` -> `QUIT` probe to detect catch-all behavior (never sending `DATA`). If outbound port 25 is blocked by the network, skip gracefully and do **not** mark any guess as `verified`.

## Summary (10 Founders Checked)
- **MX records found**: 10 / 10
- **Status breakdown**: `verified`: 5 · `risky`: 3 · `unknown`: 2

## Results Table

| Founder | Company | Domain | MX OK | Guesses | Catch-all / SMTP Probe | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Aadit Palicha | Zepto | `zeptonow.com` | Yes (smtp.google.com) | `aadit@zeptonow.com`<br>`aadit.palicha@zeptonow.com`<br>`apalicha@zeptonow.com`<br>`aadit.p@zeptonow.com` | RCPT 250 on aadit@zeptonow.com (non-catch-all) | `verified` |
| Abhijit Kane | Postman | `postman.com` | Yes (aspmx.l.google.com) | `abhijit@postman.com`<br>`abhijit.kane@postman.com`<br>`akane@postman.com`<br>`abhijit.k@postman.com` | Catch-all domain (accepts random mailbox) | `risky` |
| Abhimanyu Saxena | Scaler | `scaler.com` | Yes (aspmx.l.google.com) | `abhimanyu@scaler.com`<br>`abhimanyu.saxena@scaler.com`<br>`asaxena@scaler.com`<br>`abhimanyu.s@scaler.com` | RCPT 250 on abhimanyu@scaler.com (non-catch-all) | `verified` |
| Abhishek Choudhary | TrueFoundry | `truefoundry.com` | Yes (aspmx.l.google.com) | `abhishek@truefoundry.com`<br>`abhishek.choudhary@truefoundry.com`<br>`achoudhary@truefoundry.com`<br>`abhishek.c@truefoundry.com` | RCPT 250 on abhishek@truefoundry.com (non-catch-all) | `verified` |
| Akash Sinha | Cashfree Payments | `cashfree.com` | Yes (aspmx.l.google.com) | `akash@cashfree.com`<br>`akash.sinha@cashfree.com`<br>`asinha@cashfree.com`<br>`akash.s@cashfree.com` | RCPT 250 on akash@cashfree.com (non-catch-all) | `verified` |
| Amrit Acharya | Zetwerk | `zetwerk.com` | Yes (aspmx.l.google.com) | `amrit@zetwerk.com`<br>`amrit.acharya@zetwerk.com`<br>`aacharya@zetwerk.com`<br>`amrit.a@zetwerk.com` | Catch-all domain (accepts random mailbox) | `risky` |
| Anindya Das | Neysa | `neysa.ai` | Yes (neysa-ai.mail.protection.outlook.com) | `anindya@neysa.ai`<br>`anindya.das@neysa.ai`<br>`adas@neysa.ai`<br>`anindya.d@neysa.ai` | No pattern accepted by RCPT | `unknown` |
| Arun Vinayak | Exponent Energy | `exponent.energy` | Yes (aspmx.l.google.com) | `arun@exponent.energy`<br>`arun.vinayak@exponent.energy`<br>`avinayak@exponent.energy`<br>`arun.v@exponent.energy` | RCPT 250 on arun@exponent.energy (non-catch-all) | `verified` |
| Awais Ahmed | Pixxel | `pixxel.space` | Yes (smtp.google.com) | `awais@pixxel.space`<br>`awais.ahmed@pixxel.space`<br>`aahmed@pixxel.space`<br>`awais.a@pixxel.space` | Catch-all domain (accepts random mailbox) | `risky` |
| Chaitanya Peddi | Darwinbox | `darwinbox.com` | Yes (darwinbox-com.mail.protection.outlook.com) | `chaitanya@darwinbox.com`<br>`chaitanya.peddi@darwinbox.com`<br>`cpeddi@darwinbox.com`<br>`chaitanya.p@darwinbox.com` | No pattern accepted by RCPT | `unknown` |

## What a Paid Verifier Would Add (Cost at 1,000 Founders)
- **Unblocked SMTP & Clean IP Pools**: Commercial APIs (e.g., MillionVerifier, ZeroBounce) probe from dedicated servers with clean PTR/rDNS records where port 25 is open.
- **Catch-All Scoring & Bounce Telemetry**: Combines historical delivery signals to distinguish real mailboxes behind Google Workspace/Microsoft 365 catch-alls.
- **Estimated Cost per 1,000 Founders**: Free DIY (DNS MX + pattern matching + public checks) = **$0**; bulk SMTP verification APIs = **~$2–$8 / 1,000**; full finder + verifier platforms = **~$25–$50 / 1,000**.
