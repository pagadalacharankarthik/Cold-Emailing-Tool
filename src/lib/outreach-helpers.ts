import type { OutreachStatus } from "@/lib/types";

export const OUTREACH_STATUSES: Array<{
  value: OutreachStatus;
  label: string;
}> = [
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "replied", label: "Replied" },
  { value: "no_reply", label: "No Reply" },
  { value: "meeting", label: "Meeting" },
];

export const FOLLOW_UP_THRESHOLD_DAYS = 5;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function daysSince(isoTimestamp: string, nowMs = Date.now()): number {
  const parsed = Date.parse(isoTimestamp);
  if (Number.isNaN(parsed)) return 0;
  return Math.max(0, (nowMs - parsed) / MS_PER_DAY);
}

export function needsFollowUp(
  status: OutreachStatus,
  updatedAt: string,
  nowMs = Date.now()
): boolean {
  if (status !== "sent") return false;
  return daysSince(updatedAt, nowMs) > FOLLOW_UP_THRESHOLD_DAYS;
}

export function buildFollowUpSuggestion(
  founderName: string,
  startupName: string,
  updatedAt: string,
  nowMs = Date.now()
): string {
  const firstName = founderName.trim().split(/\s+/)[0] || "there";
  const elapsedDays = Math.floor(daysSince(updatedAt, nowMs));
  return `Sent ${elapsedDays} days ago — follow up with a short 2-line bump: "Hi ${firstName}, bumping my note on ${startupName} in case it got buried."`;
}

export function summarizeOutreachByStatus(
  records: Array<{ status: OutreachStatus }>
): Record<OutreachStatus, number> {
  const counts: Record<OutreachStatus, number> = {
    draft: 0,
    sent: 0,
    replied: 0,
    no_reply: 0,
    meeting: 0,
  };

  for (const record of records) {
    if (record.status in counts) {
      counts[record.status] += 1;
    }
  }

  return counts;
}
