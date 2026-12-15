import { describe, expect, it } from "vitest";
import { daysUntil, monthGrid, nextExams, type PlannerEvent } from "./planner";

describe("daysUntil", () => {
  it("counts calendar days in local time", () => {
    expect(daysUntil("2026-12-18T09:00:00+05:30", new Date("2026-12-15T16:00:00+05:30"))).toBe(3);
  });
  it("is 0 for later today and negative for the past", () => {
    expect(daysUntil("2026-12-15T22:00:00+05:30", new Date("2026-12-15T08:00:00+05:30"))).toBe(0);
    expect(daysUntil("2026-12-14T10:00:00+05:30", new Date("2026-12-15T08:00:00+05:30"))).toBe(-1);
  });
});

describe("monthGrid", () => {
  const grid = monthGrid(2026, 11, 1); // December 2026, weeks start Monday
  it("has 6 rows of 7 days", () => {
    expect(grid).toHaveLength(6);
    grid.forEach((row) => expect(row).toHaveLength(7));
  });
  it("starts on Monday 30 November 2026", () => {
    const first = grid[0][0];
    expect([first.getFullYear(), first.getMonth(), first.getDate(), first.getDay()]).toEqual([2026, 10, 30, 1]);
  });
  it("contains 31 December", () => {
    expect(grid.flat().some((d) => d.getMonth() === 11 && d.getDate() === 31)).toBe(true);
  });
});

describe("nextExams", () => {
  const now = new Date("2026-12-15T12:00:00+05:30");
  const ev = (id: string, kind: PlannerEvent["kind"], iso: string): PlannerEvent => ({ id, kind, title: id, starts_at: iso, subject_id: null });
  it("returns upcoming exams and quizzes soonest first, skipping past events and deadlines", () => {
    const list = [
      ev("past", "exam", "2026-12-10T10:00:00+05:30"),
      ev("chem", "exam", "2026-12-20T10:00:00+05:30"),
      ev("dl", "deadline", "2026-12-16T10:00:00+05:30"),
      ev("quiz", "quiz", "2026-12-17T10:00:00+05:30"),
    ];
    expect(nextExams(list, now, 5).map((e) => e.id)).toEqual(["quiz", "chem"]);
  });
  it("respects n", () => {
    const list = [ev("a", "exam", "2026-12-20T10:00:00+05:30"), ev("b", "exam", "2026-12-21T10:00:00+05:30")];
    expect(nextExams(list, now, 1).map((e) => e.id)).toEqual(["a"]);
  });
});
