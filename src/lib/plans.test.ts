import assert from "node:assert/strict";
import test from "node:test";
import { canCreateOutreachDraft, FREE_DRAFT_LIMIT } from "./plans";

test("allows creating new drafts below the free limit of 5", () => {
  assert.equal(FREE_DRAFT_LIMIT, 5);
  assert.equal(canCreateOutreachDraft(0, false), true);
  assert.equal(canCreateOutreachDraft(4, false), true);
});

test("blocks creating a 6th new draft on the free plan", () => {
  assert.equal(canCreateOutreachDraft(5, false), false);
  assert.equal(canCreateOutreachDraft(6, false), false);
});

test("allows updating an existing founder draft even when at the 5-draft limit", () => {
  assert.equal(canCreateOutreachDraft(5, true), true);
});
