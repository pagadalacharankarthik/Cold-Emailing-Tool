export type PlanId = "free" | "pro" | "startup";
export type WaitlistPlanId = "pro" | "startup";

export const FREE_DRAFT_LIMIT = 5;
export const PRO_MONTHLY_PRICE_INR = 299;

export function canCreateOutreachDraft(
  existingDraftCount: number,
  alreadyExistsForFounder: boolean,
  limit = FREE_DRAFT_LIMIT
): boolean {
  if (alreadyExistsForFounder) return true;
  return existingDraftCount < limit;
}
