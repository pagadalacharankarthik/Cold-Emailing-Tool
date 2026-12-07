import assert from "node:assert/strict";
import test from "node:test";
import {
  analyzeDraftClaims,
  BANNED_SELF_PRAISE_PHRASES,
  computeDraftSimilarity,
  countWords,
  generateEmailVariants,
  toTitleCase,
} from "./email-template";
import { scoreFounderAgainstProfile } from "./match";
import type { Founder, Startup, UserProfile } from "./types";

const startup1: Startup = {
  id: "s1",
  name: "Razorpay",
  domain: "razorpay.com",
  sector: "Fintech",
  stage: "Series F",
  city: "Bengaluru",
  description: "RAW_DESC_NEVER_PASTE_PAYMENT_PLATFORM_XYZ",
  short_summary: "payments infrastructure for Indian businesses",
  website: "https://razorpay.com",
  why_work_here: "Y Combinator W15 alumni scaling payment gateways.",
  source_url: "https://www.ycombinator.com/founders/harshil-mathur",
};

const founder1: Founder = {
  id: "f1",
  startup_id: "s1",
  name: "harshil mathur",
  role: "Co-founder & CEO",
  education: "IIT Roorkee",
  past_companies: ["Schlumberger"],
  interests: ["Payments", "Fintech", "Developer APIs"],
  public_profile_url: "https://www.ycombinator.com/founders/harshil-mathur",
  email_guess: "harshil@razorpay.com",
  email_status: "pattern_only",
  source_url: "https://www.ycombinator.com/founders/harshil-mathur",
  public_fact: "Razorpay started by solving payment onboarding for small merchants in Jaipur",
  public_fact_source_url: "https://www.ycombinator.com/founders/harshil-mathur",
};

const startup2: Startup = {
  id: "s2",
  name: "Postman",
  domain: "postman.com",
  sector: "Developer Tools",
  stage: "Series D",
  city: "Bengaluru",
  description: "RAW_DESC_NEVER_PASTE_API_PLATFORM_ABC",
  short_summary: "collaborative API development platform",
  website: "https://postman.com",
  why_work_here: "Built developer-first tooling from India.",
  source_url: "https://postman.com",
};

const founder2: Founder = {
  id: "f2",
  startup_id: "s2",
  name: "Abhinav Asthana",
  role: "Co-founder & CEO",
  education: "BITS Pilani",
  past_companies: ["Yahoo", "Flipkart"],
  interests: ["Developer Tools", "APIs"],
  public_profile_url: "https://postman.com",
  email_guess: "abhinav@postman.com",
  email_status: "verified",
  source_url: "https://postman.com",
};

const startup3: Startup = {
  id: "s3",
  name: "Sarvam AI",
  domain: "sarvam.ai",
  sector: "AI & ML",
  stage: "Series A",
  city: "Chennai",
  description: "RAW_DESC_NEVER_PASTE_VOICE_AI_123",
  short_summary: "sovereign voice and Indic AI models",
  website: "https://sarvam.ai",
  why_work_here: "Foundational Indian language models.",
  source_url: "https://sarvam.ai",
};

const founder3: Founder = {
  id: "f3",
  startup_id: "s3",
  name: "Vivek Raghavan",
  role: "Co-founder",
  education: "IIT Delhi",
  past_companies: ["EkStep"],
  interests: ["Voice AI", "Indic LLMs"],
  public_profile_url: "https://sarvam.ai",
  email_guess: "vivek@sarvam.ai",
  email_status: "mx_valid",
  source_url: "https://sarvam.ai",
};

test("converts names to Title Case and keeps all 3 variants distinct, factual, and under 120 words", () => {
  assert.equal(toTitleCase("aarav sharma"), "Aarav Sharma");

  const profile: UserProfile = {
    session_id: "email-test-1",
    name: "aarav sharma",
    education: ["IIT Roorkee"],
    companies: ["Flipkart"],
    skills: ["TypeScript", "Node.js", "PostgreSQL"],
    interests: ["Fintech"],
    city: "Bengaluru",
    graduation_year: "2024",
    looking_for: "a backend engineering role",
    project_url: "https://github.com/aarav/pay-kit",
  };

  const pairs = [
    { founder: founder1, startup: startup1 },
    { founder: founder2, startup: startup2 },
    { founder: founder3, startup: startup3 },
  ];

  const overlapBodies: string[] = [];

  for (const { founder, startup } of pairs) {
    const match = scoreFounderAgainstProfile(profile, founder, startup);
    const variants = generateEmailVariants(match, profile);

    assert.equal(variants.length, 3);
    const subjects = new Set(variants.map((v) => v.subject));
    assert.equal(subjects.size, 3, "All 3 variants should have unique subjects");

    for (const draft of variants) {
      assert.ok(
        draft.wordCount < 120,
        `${draft.variant} exceeded 120 words (${draft.wordCount})`
      );
      assert.equal(draft.wordCount, countWords(draft.body));
      assert.match(draft.body, /Aarav Sharma/);
      assert.match(draft.body, new RegExp(startup.name));
      assert.doesNotMatch(draft.body, /RAW_DESC_NEVER_PASTE/);
      assert.doesNotMatch(draft.body, /we share a focus on/i);

      for (const banned of BANNED_SELF_PRAISE_PHRASES) {
        assert.equal(
          draft.body.toLowerCase().includes(banned),
          false,
          `Found banned self-praise phrase "${banned}" in ${draft.variant}`
        );
      }
    }

    overlapBodies.push(variants[0].body);
  }

  // Assert public_fact is used when present (founder1) and omitted when absent (founder2)
  assert.match(overlapBodies[0], /jaipur/i);
  assert.doesNotMatch(overlapBodies[1], /jaipur/i);

  // Assert drafts across 3 different founders differ
  assert.ok(computeDraftSimilarity(overlapBodies[0], overlapBodies[1]) < 0.7);
  assert.ok(computeDraftSimilarity(overlapBodies[0], overlapBodies[2]) < 0.7);
});

test("handles zero-overlap and sparse profile gracefully without invented facts", () => {
  const sparseProfile: UserProfile = {
    session_id: "email-test-2",
    name: "priya",
    education: [],
    companies: [],
    skills: [],
    interests: [],
    city: "",
  };

  const match = scoreFounderAgainstProfile(sparseProfile, founder3, startup3);
  const variants = generateEmailVariants(match, sparseProfile);

  assert.equal(variants.length, 3);
  for (const draft of variants) {
    assert.ok(draft.wordCount < 120);
    assert.doesNotMatch(
      draft.body,
      /both studied at|both spent time at|undefined|null|\[/
    );
    assert.match(draft.body, /Priya/);
  }
});

test("analyzeDraftClaims marks fact-backed sentences green and edited unbacked sentences neutral", () => {
  const facts = [
    "Your name: Aarav Sharma",
    "Startup: Razorpay (Fintech)",
    "Shared college: IIT Roorkee",
    "Skills: TypeScript, Node.js",
  ];
  const body =
    "Hi Harshil,\n\nWe both studied at IIT Roorkee, which is how I came across Razorpay.\n\nI'm Aarav Sharma and my work focuses on TypeScript.\n\nI also love hiking in the Himalayas.\n\nBest,\nAarav Sharma";
  const result = analyzeDraftClaims(body, facts);
  assert.equal(result.totalCount, 3);
  assert.equal(result.backedCount, 2);
  assert.equal(result.items[0].backed, true);
  assert.equal(result.items[1].backed, true);
  assert.equal(result.items[2].backed, false);
});
