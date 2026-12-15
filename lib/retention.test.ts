import { describe, expect, it } from "vitest";
import { afterReview, dueReviews, INTERVALS, scheduleOnGreen } from "./retention";

const now = new Date("2026-12-15T10:00:00Z");
const days = (iso: string) => Math.round((new Date(iso).getTime() - now.getTime()) / 86_400_000);

describe("retention schedule", () => {
  it("uses 1, 3, 7, 14 day intervals", () => expect(INTERVALS).toEqual([1, 3, 7, 14]));

  it("schedules the first check a day after a concept turns green", () => {
    const s = scheduleOnGreen(now);
    expect(s.review_step).toBe(0);
    expect(days(s.review_due)).toBe(1);
  });

  it("moves step 0 to step 1 with the next check in 3 days on success", () => {
    const r = afterReview({ review_step: 0 }, true, now);
    expect(r).toMatchObject({ state: "green", review_step: 1 });
    expect(days(r.review_due)).toBe(3);
  });

  it("stays at the 14 day interval after the last step", () => {
    const r = afterReview({ review_step: 3 }, true, now);
    expect(r.review_step).toBe(3);
    expect(days(r.review_due)).toBe(14);
  });

  it("drops to amber and restarts the ladder on a miss", () => {
    const r = afterReview({ review_step: 2 }, false, now);
    expect(r).toMatchObject({ state: "amber", review_step: 0 });
    expect(days(r.review_due)).toBe(1);
  });

  it("lists only the reviews that are due", () => {
    const rows = [
      { id: "a", review_due: "2026-12-14T00:00:00Z" },
      { id: "b", review_due: "2026-12-15T10:00:00Z" },
      { id: "c", review_due: "2026-12-16T00:00:00Z" },
      { id: "d", review_due: null },
    ];
    expect(dueReviews(rows, now).map((r) => r.id)).toEqual(["a", "b"]);
  });
});
