import type { FounderMatch } from "@/lib/match";
import type { UserProfile } from "@/lib/types";

export type TemplateVariant = "overlap-led" | "question-led" | "project-led";

export interface EmailDraft {
  variant: TemplateVariant;
  label: string;
  description: string;
  subject: string;
  body: string;
  wordCount: number;
}

export const BANNED_SELF_PRAISE_PHRASES = [
  "ship quickly",
  "strong builder",
  "strong builders",
  "high-ownership",
  "10x",
  "rockstar",
  "ninja",
  "fast learner",
  "passionate builder",
] as const;

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function toTitleCase(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function firstName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return "there";
  return toTitleCase(trimmed.split(/\s+/)[0]);
}

function cleanClause(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw.trim().replace(/\s+/g, " ").replace(/\.$/, "");
}

function buildStartupContextClause(match: FounderMatch): string {
  const summary = cleanClause(match.startup.short_summary);
  if (summary) return summary;

  const bits: string[] = [];
  if (match.startup.stage) bits.push(match.startup.stage);
  if (match.startup.sector) bits.push(match.startup.sector);
  if (match.startup.city) bits.push(`in ${match.startup.city}`);
  return bits.join(" ");
}

function buildStrongestOverlapOpening(match: FounderMatch): {
  subjectHint: string;
  sentence: string;
} {
  const startupName = match.startup.name;
  const college = match.overlaps.find((o) => o.kind === "college");
  const company = match.overlaps.find((o) => o.kind === "company");
  const interest = match.overlaps.find((o) => o.kind === "interest");
  const city = match.overlaps.find((o) => o.kind === "city");

  if (college) {
    return {
      subjectHint: `${college.label} -> ${startupName}`,
      sentence: `We both studied at ${college.label}, which is how I came across your work at ${startupName}.`,
    };
  }
  if (company) {
    return {
      subjectHint: `${company.label} -> ${startupName}`,
      sentence: `I noticed we both spent time at ${company.label} before you started ${startupName}.`,
    };
  }
  if (interest) {
    return {
      subjectHint: `${interest.label} at ${startupName}`,
      sentence: `I've been following teams building in ${interest.label} and read about ${startupName}.`,
    };
  }
  if (city) {
    return {
      subjectHint: `${startupName} in ${city.label}`,
      sentence: `I'm based in ${city.label} as well and have been following ${startupName}'s progress.`,
    };
  }

  const contextClause = buildStartupContextClause(match);
  return {
    subjectHint: `Note on ${startupName}`,
    sentence: contextClause
      ? `I came across ${startupName} (${contextClause}) while researching Indian startups.`
      : `I came across ${startupName} while researching early-stage teams in India.`,
  };
}

function buildPublicFactClause(match: FounderMatch): string {
  const fact = cleanClause(match.founder.public_fact);
  if (!fact) return "";
  return `I also read that ${fact.charAt(0).toLowerCase() + fact.slice(1)}.`;
}

function buildWhoIAmLine(profile: UserProfile): string {
  const name = toTitleCase(profile.name);
  const parts: string[] = [];

  if (name) {
    parts.push(`I'm ${name}`);
  }
  if (profile.education.length > 0) {
    const year = cleanClause(profile.graduation_year);
    parts.push(
      year
        ? `a ${year} ${profile.education[0]} graduate`
        : `from ${profile.education[0]}`
    );
  }
  if (profile.companies.length > 0) {
    parts.push(`previously at ${profile.companies.slice(0, 2).join(" and ")}`);
  }

  const intro = parts.length > 0 ? `${parts.join(", ")}.` : "";
  const lookingFor = cleanClause(profile.looking_for);
  const skillsLine =
    profile.skills.length > 0
      ? `My work focuses on ${profile.skills.slice(0, 3).join(", ")}.`
      : "";

  return [intro, lookingFor ? `I'm looking for ${lookingFor}.` : "", skillsLine]
    .filter(Boolean)
    .join(" ");
}

function buildProjectLine(profile: UserProfile): string {
  const link = cleanClause(profile.project_url);
  if (!link) return "";
  return `Here is a recent project I built: ${link}`;
}

function enforceWordLimit(paragraphs: string[], maxWords = 115): string {
  const current = [...paragraphs];
  while (countWords(current.join("\n\n")) > maxWords && current.length > 3) {
    current.splice(current.length - 2, 1);
  }
  const joined = current.join("\n\n");
  if (countWords(joined) <= maxWords) {
    return joined;
  }
  return joined.split(/\s+/).slice(0, maxWords).join(" ");
}

export function generateEmailVariants(
  match: FounderMatch,
  profile: UserProfile
): EmailDraft[] {
  const founderFirst = firstName(match.founder.name);
  const startupName = match.startup.name;
  const formattedName = toTitleCase(profile.name);
  const signOff = formattedName ? `Best,\n${formattedName}` : "Best,";

  const overlapOpening = buildStrongestOverlapOpening(match);
  const publicFactClause = buildPublicFactClause(match);
  const whoIAmLine = buildWhoIAmLine(profile);
  const projectLine = buildProjectLine(profile);
  const startupContext = buildStartupContextClause(match);
  const sectorLabel = match.startup.sector || "your space";

  // 1. Overlap-led
  const overlapSubject = overlapOpening.subjectHint;
  const overlapBody = enforceWordLimit(
    [
      `Hi ${founderFirst},`,
      [overlapOpening.sentence, publicFactClause].filter(Boolean).join(" "),
      [whoIAmLine, projectLine].filter(Boolean).join(" "),
      `Would you be open to a 10-minute intro call next week if ${startupName} is hiring?`,
      signOff,
    ].filter(Boolean)
  );

  // 2. Question-led
  const questionSubject = `Question on ${startupName}'s ${sectorLabel} work`;
  const questionOpening = publicFactClause
    ? `${publicFactClause} How are you approaching ${sectorLabel} priorities at ${startupName} this quarter?`
    : `How are you approaching ${sectorLabel} priorities at ${startupName}${
        startupContext ? ` (${startupContext})` : ""
      } this quarter?`;

  const questionBody = enforceWordLimit(
    [
      `Hi ${founderFirst},`,
      questionOpening,
      [whoIAmLine, overlapOpening.sentence, projectLine]
        .filter(Boolean)
        .join(" "),
      `If it's relevant, could I send over a short note on how my background fits ${startupName}?`,
      signOff,
    ].filter(Boolean)
  );

  // 3. Project-led
  const topSkill = profile.skills[0];
  const projectSubject = topSkill
    ? `${topSkill} background for ${startupName}`
    : `Reaching out regarding ${startupName}`;
  const projectOpening = projectLine
    ? `${whoIAmLine} ${projectLine}`
    : whoIAmLine ||
      `I've been following ${startupName} in ${sectorLabel} and wanted to introduce myself.`;

  const projectBody = enforceWordLimit(
    [
      `Hi ${founderFirst},`,
      projectOpening,
      [
        overlapOpening.sentence,
        publicFactClause,
      ]
        .filter(Boolean)
        .join(" "),
      `Are you currently looking for someone with this background at ${startupName}? Happy to share more details.`,
      signOff,
    ].filter(Boolean)
  );

  return [
    {
      variant: "overlap-led",
      label: "Overlap-led",
      description: "Opens with your strongest verified shared background.",
      subject: overlapSubject,
      body: overlapBody,
      wordCount: countWords(overlapBody),
    },
    {
      variant: "question-led",
      label: "Question-led",
      description: "Opens with a focused question about the startup or founder.",
      subject: questionSubject,
      body: questionBody,
      wordCount: countWords(questionBody),
    },
    {
      variant: "project-led",
      label: "Project-led",
      description: "Leads with who you are, your skills, and any project link.",
      subject: projectSubject,
      body: projectBody,
      wordCount: countWords(projectBody),
    },
  ];
}

function tokenizeForSimilarity(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);
  const shingles = new Set<string>();
  for (let i = 0; i < words.length - 1; i += 1) {
    shingles.add(`${words[i]} ${words[i + 1]}`);
  }
  return shingles;
}

export function computeDraftSimilarity(textA: string, textB: string): number {
  const setA = tokenizeForSimilarity(textA);
  const setB = tokenizeForSimilarity(textB);
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function findSimilarDraftWarning(
  currentBody: string,
  otherBodies: string[],
  threshold = 0.65
): { similar: boolean; maxSimilarity: number } {
  let maxSimilarity = 0;
  for (const other of otherBodies) {
    const sim = computeDraftSimilarity(currentBody, other);
    if (sim > maxSimilarity) maxSimilarity = sim;
  }
  return {
    similar: maxSimilarity >= threshold,
    maxSimilarity: Math.round(maxSimilarity * 100),
  };
}

export interface ClaimCheckItem {
  sentence: string;
  backed: boolean;
  matchedFact: string | null;
}

export interface ClaimsAnalysis {
  items: ClaimCheckItem[];
  backedCount: number;
  totalCount: number;
}

export function analyzeDraftClaims(
  body: string,
  factsUsed: string[]
): ClaimsAnalysis {
  // Strip greeting ("Hi ...,") and trailing sign-off ("Best,\n...") before splitting into sentences
  const lines = body
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const contentLines = lines.filter((line, idx) => {
    if (idx === 0 && /^hi\s+/i.test(line)) return false;
    if (/^(best|thanks|regards),?$/i.test(line)) return false;
    if (idx === lines.length - 1 && lines.length >= 2 && /^(best|thanks|regards),?$/i.test(lines[idx - 1])) {
      return false;
    }
    return true;
  });

  const sentences = contentLines
    .join(" ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  // Extract meaningful fact keywords/phrases from the Facts Used list
  const factMatchers = factsUsed.map((fact) => {
    const colonIdx = fact.indexOf(":");
    const rawValue = colonIdx >= 0 ? fact.slice(colonIdx + 1) : fact;
    const tokens = rawValue
      .split(/[,/·]+/)
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length >= 2);
    return { fact, tokens };
  });

  const items: ClaimCheckItem[] = sentences.map((sentence) => {
    const lower = sentence.toLowerCase();
    for (const entry of factMatchers) {
      for (const token of entry.tokens) {
        if (lower.includes(token)) {
          return { sentence, backed: true, matchedFact: entry.fact };
        }
      }
    }
    return { sentence, backed: false, matchedFact: null };
  });

  const backedCount = items.filter((i) => i.backed).length;
  return {
    items,
    backedCount,
    totalCount: items.length,
  };
}
