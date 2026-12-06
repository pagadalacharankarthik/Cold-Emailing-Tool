import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyEmailCheckStatus,
  generateEmailPatterns,
} from "./email-check-helpers";

test("generateEmailPatterns produces first@, first.last@, flast@, first.l@", () => {
  assert.deepEqual(generateEmailPatterns("Harshil Mathur", "razorpay.com"), [
    "harshil@razorpay.com",
    "harshil.mathur@razorpay.com",
    "hmathur@razorpay.com",
    "harshil.m@razorpay.com",
  ]);
});

test("generateEmailPatterns handles honorifics and single-word names cleanly", () => {
  assert.deepEqual(
    generateEmailPatterns("Dr. Vivek Raghavan", "https://sarvam.ai/about"),
    [
      "vivek@sarvam.ai",
      "vivek.raghavan@sarvam.ai",
      "vraghavan@sarvam.ai",
      "vivek.r@sarvam.ai",
    ]
  );

  assert.deepEqual(generateEmailPatterns("Kunal", "cred.club"), [
    "kunal@cred.club",
  ]);
});

test("classifyEmailCheckStatus never marks verified without direct SMTP evidence", () => {
  assert.equal(classifyEmailCheckStatus(false, "skipped"), "unknown");
  assert.equal(classifyEmailCheckStatus(true, "skipped"), "unknown");
  assert.equal(classifyEmailCheckStatus(true, "inconclusive"), "unknown");
  assert.equal(classifyEmailCheckStatus(true, "rejected_all"), "unknown");
  assert.equal(classifyEmailCheckStatus(true, "catch_all"), "risky");
  assert.equal(classifyEmailCheckStatus(true, "verified"), "verified");
});
