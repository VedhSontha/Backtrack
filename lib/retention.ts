import type { Mastery } from "@/lib/graph/types";

/** Days until the next quick check, by review step. */
export const INTERVALS = [1, 3, 7, 14] as const;
const DAY = 86_400_000;
const plusDays = (now: Date, d: number) => new Date(now.getTime() + d * DAY).toISOString();

export function scheduleOnGreen(now: Date): { review_step: 0; review_due: string } {
  return { review_step: 0, review_due: plusDays(now, INTERVALS[0]) };
}

export function afterReview(prev: { review_step: number }, ok: boolean, now: Date): { state: Mastery; review_step: number; review_due: string } {
  if (!ok) return { state: "amber", review_step: 0, review_due: plusDays(now, INTERVALS[0]) };
  const step = Math.min(prev.review_step + 1, INTERVALS.length - 1);
  return { state: "green", review_step: step, review_due: plusDays(now, INTERVALS[step]) };
}

export function dueReviews<T extends { review_due: string | null }>(rows: T[], now: Date): T[] {
  return rows.filter((r) => r.review_due !== null && new Date(r.review_due).getTime() <= now.getTime());
}
