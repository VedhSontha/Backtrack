import { describe, expect, it } from "vitest";
import { subjectProgress } from "./progress";

describe("subjectProgress", () => {
  it("counts done topics", () => {
    const r = subjectProgress([{ status: "done" }, { status: "in_progress" }, { status: "not_started" }, { status: "done" }]);
    expect(r).toMatchObject({ done: 2, total: 4, pct: 50 });
  });
  it("returns 0% (not NaN) for a subject with no topics", () => {
    expect(subjectProgress([])).toEqual({ done: 0, total: 0, pct: 0, masteredPct: 0 });
  });
  it("reports the share of map concepts marked green", () => {
    const r = subjectProgress([{ status: "done" }], ["green", "green", "amber", "untested"]);
    expect(r.masteredPct).toBe(50);
  });
  it("rounds percentages to whole numbers", () => {
    expect(subjectProgress([{ status: "done" }, { status: "not_started" }, { status: "not_started" }]).pct).toBe(33);
  });
});
