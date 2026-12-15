import { describe, expect, it } from "vitest";
import { calc } from "./fixtures";
import { chainOf, rootCauseOf } from "./chain";

describe("chainOf", () => {
  it("includes everything a concept builds on and everything built on it", () => {
    expect(chainOf(calc, "slope").sort()).toEqual(["chainRule", "derivative", "fractions", "slope"]);
  });
  it("is just the concept for an isolated node", () => {
    expect(chainOf({ nodes: calc.nodes, links: [] }, "slope")).toEqual(["slope"]);
  });
});

describe("rootCauseOf", () => {
  it("finds the deepest gap underneath a concept", () => {
    expect(rootCauseOf(calc, { fractions: "gap", derivative: "gap" }, "chainRule")).toBe("fractions");
  });
  it("is the concept itself when nothing under it is a gap", () => {
    expect(rootCauseOf(calc, { chainRule: "gap" }, "chainRule")).toBe("chainRule");
  });
  it("is null when the concept and everything under it are fine", () => {
    expect(rootCauseOf(calc, { fractions: "gap" }, "algebra")).toBeNull();
  });
});
