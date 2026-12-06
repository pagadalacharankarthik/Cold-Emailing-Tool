import assert from "node:assert/strict";
import test from "node:test";
import {
  buildFollowUpSuggestion,
  needsFollowUp,
  summarizeOutreachByStatus,
} from "./outreach-helpers";

const NOW = Date.parse("2026-12-06T12:00:00Z");

test("needsFollowUp triggers only for sent items older than 5 days", () => {
  const fourDaysAgo = new Date(NOW - 4 * 24 * 60 * 60 * 1000).toISOString();
  const exactlyFiveDays = new Date(NOW - 5 * 24 * 60 * 60 * 1000).toISOString();
  const sixDaysAgo = new Date(NOW - 6 * 24 * 60 * 60 * 1000).toISOString();

  assert.equal(needsFollowUp("sent", fourDaysAgo, NOW), false);
  assert.equal(needsFollowUp("sent", exactlyFiveDays, NOW), false);
  assert.equal(needsFollowUp("sent", sixDaysAgo, NOW), true);
  assert.equal(needsFollowUp("draft", sixDaysAgo, NOW), false);
  assert.equal(needsFollowUp("replied", sixDaysAgo, NOW), false);
  assert.equal(needsFollowUp("no_reply", sixDaysAgo, NOW), false);
  assert.equal(needsFollowUp("meeting", sixDaysAgo, NOW), false);
});

test("buildFollowUpSuggestion produces concise factual follow-up prompt", () => {
  const sixDaysAgo = new Date(NOW - 6 * 24 * 60 * 60 * 1000).toISOString();
  const msg = buildFollowUpSuggestion("Harshil Mathur", "Razorpay", sixDaysAgo, NOW);
  assert.match(msg, /Sent 6 days ago/);
  assert.match(msg, /Hi Harshil/);
  assert.match(msg, /Razorpay/);
});

test("summarizeOutreachByStatus counts every status accurately", () => {
  const counts = summarizeOutreachByStatus([
    { status: "draft" },
    { status: "sent" },
    { status: "sent" },
    { status: "replied" },
    { status: "meeting" },
  ]);

  assert.deepEqual(counts, {
    draft: 1,
    sent: 2,
    replied: 1,
    no_reply: 0,
    meeting: 1,
  });
});
