import assert from "node:assert/strict";
import test from "node:test";
import { countWords, generateEmailVariants } from "./email-template";
import { scoreFounderAgainstProfile } from "./match";
import type { Founder, Startup, UserProfile } from "./types";

const startup: Startup = {
  id: "s1",
  name: "Razorpay",
  domain: "razorpay.com",
  sector: "Fintech",
  stage: "Series F",
  city: "Bengaluru",
  description: "Full-stack payment gateway and business banking platform for Indian businesses.",
  website: "https://razorpay.com",
  why_work_here: "Y Combinator W15 alumni scaling payment gateways.",
  source_url: "https://www.ycombinator.com/founders/harshil-mathur",
};

const founder: Founder = {
  id: "f1",
  startup_id: "s1",
  name: "Harshil Mathur",
  role: "Co-founder & CEO",
  education: "IIT Roorkee",
  past_companies: ["Schlumberger"],
  interests: ["Payments", "Fintech", "Developer APIs"],
  public_profile_url: "https://www.ycombinator.com/founders/harshil-mathur",
  email_guess: "harshil@razorpay.com",
  email_status: "pattern_only",
  source_url: "https://www.ycombinator.com/founders/harshil-mathur",
};

test("all 3 variants stay under 120 words and include only real overlaps and user facts", () => {
  const profile: UserProfile = {
    session_id: "email-test-1",
    name: "Aarav Sharma",
    education: ["IIT Roorkee"],
    companies: ["Flipkart"],
    skills: ["TypeScript", "Node.js", "PostgreSQL"],
    interests: ["Fintech"],
    city: "Bengaluru",
  };

  const match = scoreFounderAgainstProfile(profile, founder, startup);
  const variants = generateEmailVariants(match, profile);

  assert.equal(variants.length, 3);
  for (const draft of variants) {
    assert.ok(
      draft.wordCount < 120,
      `${draft.variant} exceeded 120 words (${draft.wordCount})`
    );
    assert.equal(draft.wordCount, countWords(draft.body));
    assert.match(draft.body, /Harshil/);
    assert.match(draft.body, /Razorpay/);
    assert.match(draft.body, /Aarav Sharma/);
    assert.match(draft.body, /IIT Roorkee/);
    assert.match(draft.body, /Flipkart/);
    assert.doesNotMatch(draft.body, /Google|Meta|Stanford/);
  }
});

test("handles zero-overlap and sparse profile gracefully without invented facts", () => {
  const sparseProfile: UserProfile = {
    session_id: "email-test-2",
    name: "Priya",
    education: [],
    companies: [],
    skills: [],
    interests: [],
    city: "",
  };

  const match = scoreFounderAgainstProfile(sparseProfile, founder, startup);
  const variants = generateEmailVariants(match, sparseProfile);

  assert.equal(variants.length, 3);
  for (const draft of variants) {
    assert.ok(draft.wordCount < 120);
    assert.doesNotMatch(draft.body, /both studied at|both worked at|undefined|null|\[/);
    assert.match(draft.body, /Priya/);
  }
});
