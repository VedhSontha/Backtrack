import { describe, expect, it } from "vitest";
import { dependentsOf, estimateMinutes, recoveryPath, unlocks } from "./unlock";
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
