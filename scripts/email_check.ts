import dns from "node:dns/promises";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import {
  classifyEmailCheckStatus,
  generateEmailPatterns,
  type SampleEmailStatus,
  type SmtpProbeOutcome,
} from "../src/lib/email-check-helpers";
import { loadLocalEnv } from "./env";

/**
 * WHAT A PAID EMAIL VERIFIER ADDS BEYOND THIS FREE DNS + SMTP CHECK:
 * -----------------------------------------------------------------
 * 1. Unblocked SMTP Infrastructure & Clean IP Reputation:
 *    Residential ISPs and cloud VMs (AWS/GCP/Vercel/GitHub Actions) commonly block
 *    outbound TCP port 25 to curb spam. Paid verifiers (e.g., MillionVerifier,
 *    ZeroBounce, NeverBounce, Hunter) maintain dedicated SMTP relay fleets with
 *    clean IP pools, valid PTR/rDNS records, and rate-limited rotation per MX host.
 * 2. Catch-All Disambiguation:
 *    Google Workspace, Microsoft 365, and custom corporate gateways often return
 *    250 OK for any RCPT TO (catch-all) or throttle probes. Paid verifiers layer
 *    historical bounce telemetry, known pattern frequencies per domain, and
 *    SMTP response-timing/behavioral heuristics to score catch-all addresses.
 * 3. Suppression & Risk Intelligence:
 *    Paid APIs maintain global lists of disposable domains, role accounts
 *    (info@, sales@), spam traps, and recently hard-bounced mailboxes, keeping
 *    bounce rates below ~2% so your sending domain's DKIM/SPF/DMARC reputation
 *    stays healthy at scale.
 * 4. Typical Cost at 1,000 Founders:
 *    - Free approach (DNS MX + pattern matching + manual LinkedIn/about check): $0.
 *    - Paid bulk verification (e.g., MillionVerifier / ZeroBounce): ~$2–$8 per 1,000 checks.
 *    - Full enrichment + verification (e.g., Hunter / Apollo / Prospeo): ~$25–$50 per 1,000 founders.
 */

interface FounderQueryRow {
  id: string;
  name: string;
  email_guess: string;
  startups: {
    id: string;
    name: string;
    domain: string;
  };
}

interface MxResult {
  mxOk: boolean;
  mxHost: string;
  note: string;
}

interface SmtpProbeResult {
  outcome: SmtpProbeOutcome;
  verifiedEmail: string | null;
  note: string;
}

async function checkDomainMx(domain: string): Promise<MxResult> {
  try {
    const records = await dns.resolveMx(domain);
    if (!records || records.length === 0) {
      return { mxOk: false, mxHost: "", note: "No MX records" };
    }
    const sorted = [...records].sort((a, b) => a.priority - b.priority);
    return {
      mxOk: true,
      mxHost: sorted[0].exchange,
      note: sorted[0].exchange,
    };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code ?? "ERR";
    return { mxOk: false, mxHost: "", note: `DNS ${code}` };
  }
}

/**
 * Performs a read-only SMTP handshake (EHLO -> MAIL FROM:<> -> RCPT TO -> QUIT)
 * on port 25 without sending DATA or any email. Gracefully skips if port 25 is
 * blocked by the local network/ISP.
 */
function probeSmtpRcpt(
  mxHost: string,
  domain: string,
  candidates: string[]
): Promise<SmtpProbeResult> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: mxHost, port: 25 });
    const timeoutMs = 3000;
    let settled = false;
    let buffer = "";
    let step:
      | "banner"
      | "ehlo"
      | "mail_from"
      | "catch_all"
      | "candidate"
      | "quit" = "banner";
    let candidateIndex = 0;

    const finish = (result: SmtpProbeResult) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    };

    socket.setTimeout(timeoutMs);

    socket.on("timeout", () => {
      finish({
        outcome: "skipped",
        verifiedEmail: null,
        note: "Skipped (port 25 timed out / blocked by network)",
      });
    });

    socket.on("error", (err: NodeJS.ErrnoException) => {
      finish({
        outcome: "skipped",
        verifiedEmail: null,
        note: `Skipped (port 25 ${err.code ?? "unreachable"})`,
      });
    });

    const sendLine = (line: string) => {
      socket.write(`${line}\r\n`);
    };

    const handleSmtpResponse = (code: number) => {
      if (step === "banner") {
        if (code !== 220) {
          finish({
            outcome: "inconclusive",
            verifiedEmail: null,
            note: `Unexpected banner (${code})`,
          });
          return;
        }
        step = "ehlo";
        sendLine("EHLO local-check.invalid");
        return;
      }

      if (step === "ehlo") {
        if (code >= 400) {
          finish({
            outcome: "inconclusive",
            verifiedEmail: null,
            note: `EHLO rejected (${code})`,
          });
          return;
        }
        step = "mail_from";
        sendLine("MAIL FROM:<>");
        return;
      }

      if (step === "mail_from") {
        if (code >= 400) {
          finish({
            outcome: "inconclusive",
            verifiedEmail: null,
            note: `MAIL FROM rejected (${code})`,
          });
          return;
        }
        step = "catch_all";
        const randomLocal = `nonexistent-probe-${Date.now().toString(36)}`;
        sendLine(`RCPT TO:<${randomLocal}@${domain}>`);
        return;
      }

      if (step === "catch_all") {
        if (code >= 200 && code < 300) {
          step = "quit";
          sendLine("QUIT");
          finish({
            outcome: "catch_all",
            verifiedEmail: null,
            note: "Catch-all domain (accepts random mailbox)",
          });
          return;
        }

        if (code >= 500 && candidates.length > 0) {
          step = "candidate";
          candidateIndex = 0;
          sendLine(`RCPT TO:<${candidates[0]}>`);
          return;
        }

        step = "quit";
        sendLine("QUIT");
        finish({
          outcome: "inconclusive",
          verifiedEmail: null,
          note: `Catch-all probe returned ${code}`,
        });
        return;
      }

      if (step === "candidate") {
        const testedEmail = candidates[candidateIndex];
        if (code >= 200 && code < 300) {
          step = "quit";
          sendLine("QUIT");
          finish({
            outcome: "verified",
            verifiedEmail: testedEmail,
            note: `RCPT 250 on ${testedEmail} (non-catch-all)`,
          });
          return;
        }

        candidateIndex += 1;
        if (candidateIndex < candidates.length) {
          sendLine(`RCPT TO:<${candidates[candidateIndex]}>`);
          return;
        }

        step = "quit";
        sendLine("QUIT");
        finish({
          outcome: code >= 500 ? "rejected_all" : "inconclusive",
          verifiedEmail: null,
          note: "No pattern accepted by RCPT",
        });
      }
    };

    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (!line) continue;
        // Multi-line SMTP responses have '-' after the 3-digit code; wait for space ' '
        const match = line.match(/^(\d{3})([ -])(.*)$/);
        if (match && match[2] === " ") {
          handleSmtpResponse(Number(match[1]));
          if (settled) break;
        }
      }
    });
  });
}

async function main(): Promise<void> {
  loadLocalEnv();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local"
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: rows, error } = await supabase
    .from("founders")
    .select("id, name, email_guess, startups!inner(id, name, domain)")
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch founders: ${error.message}`);
  }

  // Pick a deterministic sample of 10 founders across 10 distinct startup domains
  const seenDomains = new Set<string>();
  const sample: FounderQueryRow[] = [];
  for (const row of (rows ?? []) as unknown as FounderQueryRow[]) {
    const domain = row.startups?.domain?.trim().toLowerCase();
    if (!domain || seenDomains.has(domain)) continue;
    seenDomains.add(domain);
    sample.push(row);
    if (sample.length === 10) break;
  }

  if (sample.length === 0) {
    throw new Error("No founders found in Supabase. Run `npm run import` first.");
  }

  const reportRows: Array<{
    founder: string;
    company: string;
    domain: string;
    mxOk: boolean;
    mxNote: string;
    guesses: string[];
    smtpNote: string;
    status: SampleEmailStatus;
  }> = [];

  const pendingUpdates: Array<{
    id: string;
    name: string;
    status: SampleEmailStatus;
    verifiedEmail: string | null;
  }> = [];

  for (const item of sample) {
    const domain = item.startups.domain.trim().toLowerCase();
    const guesses = generateEmailPatterns(item.name, domain);
    const mx = await checkDomainMx(domain);

    let smtp: SmtpProbeResult = {
      outcome: "skipped",
      verifiedEmail: null,
      note: "Skipped (no MX record)",
    };

    if (mx.mxOk && mx.mxHost) {
      smtp = await probeSmtpRcpt(mx.mxHost, domain, guesses);
    }

    const status = classifyEmailCheckStatus(mx.mxOk, smtp.outcome);
    pendingUpdates.push({
      id: item.id,
      name: item.name,
      status,
      verifiedEmail: smtp.verifiedEmail,
    });

    reportRows.push({
      founder: item.name,
      company: item.startups.name,
      domain,
      mxOk: mx.mxOk,
      mxNote: mx.note,
      guesses,
      smtpNote: smtp.note,
      status,
    });
  }

  const docsDir = path.resolve(process.cwd(), "docs");
  fs.mkdirSync(docsDir, { recursive: true });
  const outputPath = path.join(docsDir, "email_sample.md");

  const mxPassCount = reportRows.filter((r) => r.mxOk).length;
  const verifiedCount = reportRows.filter((r) => r.status === "verified").length;
  const riskyCount = reportRows.filter((r) => r.status === "risky").length;
  const unknownCount = reportRows.filter((r) => r.status === "unknown").length;

  const lines: string[] = [
    "# Founder Email Verification Sample (10 Founders)",
    "",
    "Generated deterministically by `scripts/email_check.ts` without sending any email.",
    "",
    "## Method",
    "1. Load 10 founders across 10 distinct startup domains from Supabase.",
    "2. Generate 4 pattern guesses per founder (`first@`, `first.last@`, `flast@`, `first.l@`).",
    "3. Query DNS `MX` records via Node's `node:dns/promises`.",
    "4. Attempt a read-only TCP port 25 `EHLO` -> `MAIL FROM:<>` -> `RCPT TO:<nonexistent@domain>` -> `QUIT` probe to detect catch-all behavior (never sending `DATA`). If outbound port 25 is blocked by the network, skip gracefully and do **not** mark any guess as `verified`.",
    "",
    `## Summary (${reportRows.length} Founders Checked)`,
    `- **MX records found**: ${mxPassCount} / ${reportRows.length}`,
    `- **Status breakdown**: \`verified\`: ${verifiedCount} · \`risky\`: ${riskyCount} · \`unknown\`: ${unknownCount}`,
    "",
    "## Results Table",
    "",
    "| Founder | Company | Domain | MX OK | Guesses | Catch-all / SMTP Probe | Status |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...reportRows.map(
      (r) =>
        `| ${r.founder} | ${r.company} | \`${r.domain}\` | ${
          r.mxOk ? `Yes (${r.mxNote})` : `No (${r.mxNote})`
        } | ${r.guesses.map((g) => `\`${g}\``).join("<br>")} | ${r.smtpNote} | \`${
          r.status
        }\` |`
    ),
    "",
    "## What a Paid Verifier Would Add (Cost at 1,000 Founders)",
    "- **Unblocked SMTP & Clean IP Pools**: Commercial APIs (e.g., MillionVerifier, ZeroBounce) probe from dedicated servers with clean PTR/rDNS records where port 25 is open.",
    "- **Catch-All Scoring & Bounce Telemetry**: Combines historical delivery signals to distinguish real mailboxes behind Google Workspace/Microsoft 365 catch-alls.",
    "- **Estimated Cost per 1,000 Founders**: Free DIY (DNS MX + pattern matching + public checks) = **$0**; bulk SMTP verification APIs = **~$2–$8 / 1,000**; full finder + verifier platforms = **~$25–$50 / 1,000**.",
    "",
  ];

  fs.writeFileSync(outputPath, lines.join("\n"), "utf8");
  console.log(
    `Checked ${reportRows.length} founders (MX OK: ${mxPassCount}, verified: ${verifiedCount}, risky: ${riskyCount}, unknown: ${unknownCount}).`
  );
  console.log(`Wrote report to ${outputPath}`);

  for (const row of pendingUpdates) {
    const updatePayload: { email_status: SampleEmailStatus; email_guess?: string } = {
      email_status: row.status,
    };
    if (row.verifiedEmail) {
      updatePayload.email_guess = row.verifiedEmail;
    }

    const { error: updateError } = await supabase
      .from("founders")
      .update(updatePayload)
      .eq("id", row.id);

    if (updateError) {
      throw new Error(
        `Failed updating email_status for ${row.name} (${row.status}): ${updateError.message}. ` +
          `Run this SQL in Supabase SQL Editor:\n` +
          `alter table public.founders drop constraint if exists founders_email_status_check;\n` +
          `alter table public.founders add constraint founders_email_status_check check (email_status in ('unverified', 'pattern_only', 'mx_valid', 'verified', 'risky', 'unknown'));`
      );
    }
  }

  console.log(`Updated email_status in Supabase for ${pendingUpdates.length} founders.`);
}

main().catch((err) => {
  console.error("email_check failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
