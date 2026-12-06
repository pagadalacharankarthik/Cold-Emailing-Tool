export type SampleEmailStatus = "verified" | "risky" | "unknown";

export type SmtpProbeOutcome =
  | "verified"
  | "catch_all"
  | "rejected_all"
  | "inconclusive"
  | "skipped";

/**
 * Generates deterministic corporate email pattern guesses in priority order:
 * 1) first@domain
 * 2) first.last@domain
 * 3) flast@domain
 * 4) first.l@domain
 */
export function generateEmailPatterns(
  founderName: string,
  domain: string
): string[] {
  const cleanDomain = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (!cleanDomain) return [];

  const tokens = founderName
    .trim()
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 0);

  if (tokens.length === 0) return [];
  if (
    tokens.length > 1 &&
    ["dr", "prof", "mr", "ms", "mrs"].includes(tokens[0])
  ) {
    tokens.shift();
  }

  const first = tokens[0];
  const last = tokens.length > 1 ? tokens[tokens.length - 1] : "";

  const candidates = [`${first}@${cleanDomain}`];
  if (last) {
    candidates.push(`${first}.${last}@${cleanDomain}`);
    candidates.push(`${first[0]}${last}@${cleanDomain}`);
    candidates.push(`${first}.${last[0]}@${cleanDomain}`);
  }

  return Array.from(new Set(candidates));
}

/**
 * Maps DNS MX + SMTP probe results to verified | risky | unknown.
 * Never marks a guess as verified without direct non-catch-all SMTP evidence.
 */
export function classifyEmailCheckStatus(
  mxOk: boolean,
  smtpOutcome: SmtpProbeOutcome
): SampleEmailStatus {
  if (!mxOk) return "unknown";
  if (smtpOutcome === "verified") return "verified";
  if (smtpOutcome === "catch_all") return "risky";
  return "unknown";
}
