import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeText,
  rankFoundersForProfile,
  scoreFounderAgainstProfile,
} from "./match";
import type { Founder, Startup, UserProfile } from "./types";

const sampleStartup: Startup = {
  id: "s1",
  name: "Sarvam AI",
  domain: "sarvam.ai",
  sector: "AI",
  stage: "Series B",
  city: "Bengaluru",
  description: "Builds sovereign Indian-language LLMs and multimodal generative AI models.",
  website: "https://www.sarvam.ai",
  why_work_here: "Backed by Lightspeed and Peak XV.",
  source_url: "https://en.wikipedia.org/wiki/Sarvam_AI",
};

const sampleFounder: Founder = {
  id: "f1",
  startup_id: "s1",
  name: "Pratyush Kumar",
  role: "Co-founder",
  education: "IIT Bombay; ETH Zurich",
  past_companies: ["IBM Research", "Microsoft Research", "AI4Bharat"],
  interests: ["Indian language AI", "Open-source AI", "Research"],
  public_profile_url: "",
  email_guess: "pratyush@sarvam.ai",
  email_status: "pattern_only",
  source_url: "https://foundersfeed.in/sarvam-ai-founders-indian-language-ai/",
};

test("normalizeText handles casing, whitespace, and punctuation", () => {
  assert.equal(normalizeText("  IIT-B "), "iit b");
  assert.equal(normalizeText("NMIMS Mumbai (dropout)"), "nmims mumbai");
});

test("handles college and city aliases deterministically (+3 college, +3 company, +2 interest, +1 city)", () => {
  const profile: UserProfile = {
    session_id: "test-1",
    name: "Aarav",
    education: ["IIT-B"], // Alias for IIT Bombay
    companies: ["Microsoft"], // Alias for Microsoft Research
    skills: ["TypeScript"],
    interests: ["Generative AI"], // Alias for AI / Indian language AI
    city: "Bangalore", // Alias for Bengaluru
  };

  const result = scoreFounderAgainstProfile(profile, sampleFounder, sampleStartup);

  // +3 college (IIT Bombay) + 3 company (Microsoft) + 2 interest (AI) + 1 city (Bengaluru) = 9
  assert.equal(result.score, 9);
  assert.equal(result.overlaps.length, 4);
  assert.match(result.reason, /Both studied at IIT Bombay/);
  assert.match(result.reason, /both worked at Microsoft/);
  assert.match(result.reason, /shared interest in AI/);
  assert.match(result.reason, /both in Bengaluru/);
});

test("builds reason strictly from real overlaps without inventing unshared facts", () => {
  const profile: UserProfile = {
    session_id: "test-2",
    name: "Neha",
    education: ["NIT-W"],
    companies: ["Flipkart"],
    skills: [],
    interests: [],
    city: "Hyderabad",
  };

  const nitFounder: Founder = {
    ...sampleFounder,
    id: "f2",
    name: "Test Founder",
    education: "NIT Warangal",
    past_companies: ["Flipkart"],
    interests: ["Developer Tools"],
  };
  const fintechStartup: Startup = {
    ...sampleStartup,
    id: "s2",
    name: "TestCo",
    sector: "SaaS",
    city: "Mumbai",
    description: "B2B SaaS workflows.",
  };

  const result = scoreFounderAgainstProfile(profile, nitFounder, fintechStartup);
  assert.equal(result.score, 6);
  assert.equal(
    result.reason,
    "Both studied at NIT Warangal; both worked at Flipkart"
  );
});

test("returns honest zero-score fallback when there is no overlap and ranks lower", () => {
  const profile: UserProfile = {
    session_id: "test-3",
    name: "Rohan",
    education: ["Pune University"],
    companies: ["LocalCo"],
    skills: ["Go"],
    interests: ["Spacetech"],
    city: "Pune",
  };

  const fintechStartup: Startup = {
    ...sampleStartup,
    id: "s3",
    name: "FinCo",
    sector: "Fintech",
    city: "Mumbai",
    description: "Retail payments app.",
  };
  const fintechFounder: Founder = {
    ...sampleFounder,
    id: "f3",
    startup_id: "s3",
    name: "Arjun",
    education: "IIT Roorkee",
    past_companies: ["Schlumberger"],
    interests: ["Payments"],
  };

  const spaceStartup: Startup = {
    ...sampleStartup,
    id: "s4",
    name: "OrbitCo",
    sector: "Spacetech",
    city: "Chennai",
    description: "Satellites.",
  };
  const spaceFounder: Founder = {
    ...sampleFounder,
    id: "f4",
    startup_id: "s4",
    name: "Meera",
    education: "BITS Pilani",
    past_companies: [],
    interests: ["Spacetech"],
  };

  const ranked = rankFoundersForProfile(profile, [
    { ...fintechFounder, startups: fintechStartup },
    { ...spaceFounder, startups: spaceStartup },
  ]);

  assert.equal(ranked[0].founder.name, "Meera");
  assert.equal(ranked[0].score, 2);

  assert.equal(ranked[1].founder.name, "Arjun");
  assert.equal(ranked[1].score, 0);
  assert.equal(ranked[1].overlaps.length, 0);
  assert.equal(
    ranked[1].reason,
    "No direct overlap; matched on interest in Fintech"
  );
});
