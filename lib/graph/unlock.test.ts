import { describe, expect, it } from "vitest";
import { afterFixing, dependentsOf, estimateMinutes, recoveryPath, unlocks } from "./unlock";
import { calc } from "./fixtures";

describe("dependentsOf", () => {
  it("finds everything that builds on a concept, directly or not", () => {
    expect(new Set(dependentsOf(calc, "fractions"))).toEqual(new Set(["slope", "derivative", "chainRule"]));
    expect(dependentsOf(calc, "chainRule")).toEqual([]);
  });
});

describe("unlocks", () => {
  it("skips concepts already understood and sorts by level", () => {
    expect(unlocks(calc, "fractions", { derivative: "green" })).toEqual(["slope", "chainRule"]);
  });
  it("does not count a concept that another unresolved prerequisite still blocks", () => {
    // derivative also needs algebra, which is a gap: fixing fractions alone doesn't open it (or chain rule above it)
    expect(unlocks(calc, "fractions", { algebra: "gap" })).toEqual(["slope"]);
    expect(unlocks(calc, "fractions", {})).toEqual(["slope"]); // algebra untested: unknown, so not claimed
  });
  it("counts the whole chain once the other prerequisites are in place", () => {
    expect(unlocks(calc, "fractions", { algebra: "green" })).toEqual(["slope", "derivative", "chainRule"]);
    expect(unlocks(calc, "fractions", { algebra: "amber" })).toEqual(["slope", "derivative", "chainRule"]);
  });
});

describe("recoveryPath", () => {
  it("walks from the root cause up to the target", () => {
    expect(recoveryPath(calc, "fractions", "chainRule")).toEqual(["fractions", "slope", "derivative", "chainRule"]);
  });
  it("is just the root when root and target are the same", () => {
    expect(recoveryPath(calc, "slope", "slope")).toEqual(["slope"]);
  });
  it("is empty when the target does not build on the root", () => {
    expect(recoveryPath(calc, "chainRule", "fractions")).toEqual([]);
  });
});

describe("estimateMinutes", () => {
  it("counts 12 min per gap or untested concept and 6 per shaky one", () => {
    expect(estimateMinutes(["slope", "derivative"], { slope: "gap", derivative: "amber" })).toBe(18);
    expect(estimateMinutes(["slope", "derivative", "chainRule"], { slope: "green" })).toBe(24);
  });
});

describe("afterFixing", () => {
  // Breaks if the preview invents a state: it showed an unlocked gap as "Not tested" while the concept's details
  // panel (which shows the real state) said "Gap", on the same screen.
  it("changes only the root: everything it unlocks keeps its own state", () => {
    const now = { fractions: "gap", slope: "gap", derivative: "amber" } as const;
    const after = afterFixing(now, "fractions");
    expect(after).toEqual({ fractions: "green", slope: "gap", derivative: "amber" });
  });

  it("leaves the map it was given untouched", () => {
    const now = { fractions: "gap" as const };
    afterFixing(now, "fractions");
    expect(now).toEqual({ fractions: "gap" });
  });
});
