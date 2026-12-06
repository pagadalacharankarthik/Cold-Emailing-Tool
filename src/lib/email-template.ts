import type { FounderMatch } from "@/lib/match";
import type { UserProfile } from "@/lib/types";

export type TemplateVariant = "overlap-led" | "company-led" | "curiosity-led";

export interface EmailDraft {
  variant: TemplateVariant;
  label: string;
  description: string;
  subject: string;
  body: string;
  wordCount: number;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function firstName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return "there";
  return trimmed.split(/\s+/)[0];
}

function conciseDescription(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  const firstPeriod = cleaned.indexOf(".");
  const sentence =
    firstPeriod > 15 && firstPeriod < 140
      ? cleaned.slice(0, firstPeriod)
      : cleaned.slice(0, 120);
  return sentence.replace(/\.$/, "");
}

function buildOverlapSentence(match: FounderMatch): string {
  const college = match.overlaps.find((o) => o.kind === "college");
  const company = match.overlaps.find((o) => o.kind === "company");
  const interest = match.overlaps.find((o) => o.kind === "interest");
  const city = match.overlaps.find((o) => o.kind === "city");

  const parts: string[] = [];
  if (college) parts.push(`we both studied at ${college.label}`);
  if (company) parts.push(`we both spent time at ${company.label}`);
  if (interest && parts.length < 2) {
    parts.push(`we share a focus on ${interest.label}`);
  }
  if (city && parts.length === 0) {
    parts.push(`we're both based in ${city.label}`);
  }

  if (parts.length === 0) return "";
  if (parts.length === 1) return `I noticed ${parts[0]}.`;
  return `I noticed ${parts[0]} and ${parts[1]}.`;
}

function buildUserFactSentence(profile: UserProfile): string {
  const bits: string[] = [];

  if (profile.companies.length > 0) {
    bits.push(
      `previously worked at ${profile.companies.slice(0, 2).join(" and ")}`
    );
  } else if (profile.education.length > 0) {
    bits.push(`studied at ${profile.education[0]}`);
  }

  if (profile.skills.length > 0) {
    bits.push(`work primarily with ${profile.skills.slice(0, 3).join(", ")}`);
  }

  if (bits.length === 0) return "";
  if (bits.length === 1) return `I ${bits[0]}.`;
  return `I ${bits[0]} and ${bits[1]}.`;
}

function enforceWordLimit(paragraphs: string[], maxWords = 115): string {
  // Keep greeting (index 0), core body, and sign-off (last index),
  // trimming optional middle sentences if needed to stay strictly under 120 words.
  const current = [...paragraphs];
  while (countWords(current.join("\n\n")) > maxWords && current.length > 3) {
    current.splice(current.length - 2, 1);
  }
  const joined = current.join("\n\n");
  if (countWords(joined) <= maxWords) {
    return joined;
  }
  // Hard fallback word cap if an individual paragraph was unusually long
  const words = joined.split(/\s+/);
  return words.slice(0, maxWords).join(" ");
}

export function generateEmailVariants(
  match: FounderMatch,
  profile: UserProfile
): EmailDraft[] {
  const founderFirst = firstName(match.founder.name);
  const startupName = match.startup.name;
  const startupDesc = conciseDescription(match.startup.description);
  const overlapLine = buildOverlapSentence(match);
  const userFactLine = buildUserFactSentence(profile);
  const topInterest =
    match.overlaps.find((o) => o.kind === "interest")?.label ||
    match.startup.sector ||
    "what you're building";

  const signOff = profile.name.trim()
    ? `Best,\n${profile.name.trim()}`
    : "Best,";

  // 1. Overlap-led
  const overlapSubject = overlapLine
    ? `${match.overlaps[0].label} + ${startupName}`
    : `Quick note on ${startupName}`;

  const overlapParagraphs = [
    `Hi ${founderFirst},`,
    overlapLine
      ? `${overlapLine} I've been following what you're building at ${startupName}${
          startupDesc ? ` (${startupDesc.charAt(0).toLowerCase() + startupDesc.slice(1)})` : ""
        }.`
      : `I've been following ${startupName}${
          startupDesc ? ` and how you're ${startupDesc.charAt(0).toLowerCase() + startupDesc.slice(1)}` : ""
        }.`,
    userFactLine ||
      `I'm exploring roles in ${topInterest} and would love to contribute to an early-stage team.`,
    `Would you be open to a brief 15-minute chat if you're hiring or open to strong builders right now?`,
    signOff,
  ].filter(Boolean);

  const overlapBody = enforceWordLimit(overlapParagraphs);

  // 2. Company-led
  const companySubject = `Contributing to ${startupName}`;
  const companyParagraphs = [
    `Hi ${founderFirst},`,
    startupDesc
      ? `What stood out to me about ${startupName} is your focus on ${
          startupDesc.charAt(0).toLowerCase() + startupDesc.slice(1)
        }.`
      : `I've been closely following ${startupName}'s work in ${topInterest}.`,
    [userFactLine, overlapLine].filter(Boolean).join(" ") ||
      `I'm actively targeting high-ownership roles at Indian startups in ${topInterest}.`,
    `If you're looking for someone who can ship quickly at ${startupName}, I'd value a short conversation.`,
    signOff,
  ].filter(Boolean);

  const companyBody = enforceWordLimit(companyParagraphs);

  // 3. Curiosity-led
  const curiositySubject = `Question on ${startupName}'s ${
    match.startup.sector || "roadmap"
  }`;
  const curiosityParagraphs = [
    `Hi ${founderFirst},`,
    `I've been digging into ${topInterest} startups in India and ${startupName} stood out${
      match.startup.city ? ` in ${match.startup.city}` : ""
    }.`,
    [overlapLine, userFactLine].filter(Boolean).join(" ") ||
      `I'm looking for my next role working directly with founders.`,
    `How are you thinking about scaling the team at ${startupName} over the next few months? Happy to share my background if helpful.`,
    signOff,
  ].filter(Boolean);

  const curiosityBody = enforceWordLimit(curiosityParagraphs);

  return [
    {
      variant: "overlap-led",
      label: "Overlap-led",
      description: "Leads with your strongest verified shared background.",
      subject: overlapSubject,
      body: overlapBody,
      wordCount: countWords(overlapBody),
    },
    {
      variant: "company-led",
      label: "Company-led",
      description: "Leads with what the startup builds and how your skills fit.",
      subject: companySubject,
      body: companyBody,
      wordCount: countWords(companyBody),
    },
    {
      variant: "curiosity-led",
      label: "Curiosity-led",
      description: "Short founder-focused question tied to your background.",
      subject: curiositySubject,
      body: curiosityBody,
      wordCount: countWords(curiosityBody),
    },
  ];
}
