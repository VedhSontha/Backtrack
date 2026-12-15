import { describe, expect, it } from "vitest";
import { nextStepAfter, stepHref } from "./flow";

describe("nextStepAfter", () => {
  it("investigates the concept an X-ray flagged", () => {
    expect(nextStepAfter({ kind: "xray", nodeId: "slope" })).toEqual({ feature: "rootcause", nodeId: "slope" });
  });
  it("teaches the root cause a diagnosis found", () => {
    expect(nextStepAfter({ kind: "rootcause", root: "fractions" })).toEqual({ feature: "lesson", nodeId: "fractions" });
  });
  it("asks for a teach-back after a lesson", () => {
    expect(nextStepAfter({ kind: "lesson", nodeId: "fractions" })).toEqual({ feature: "teachback", nodeId: "fractions" });
  });
  it("challenges a good explanation and re-teaches a weak one", () => {
    expect(nextStepAfter({ kind: "teachback", nodeId: "f", verdict: "correct" })).toEqual({ feature: "flaw", nodeId: "f" });
    expect(nextStepAfter({ kind: "teachback", nodeId: "f", verdict: "partial" })).toEqual({ feature: "lesson", nodeId: "f" });
    expect(nextStepAfter({ kind: "teachback", nodeId: "f", verdict: "wrong" })).toEqual({ feature: "lesson", nodeId: "f" });
  });
  it("schedules a review after a passed challenge and re-teaches after a failed one", () => {
    expect(nextStepAfter({ kind: "flaw", nodeId: "f", passed: true })).toEqual({ feature: "review-scheduled", nodeId: "f" });
    expect(nextStepAfter({ kind: "flaw", nodeId: "f", passed: false })).toEqual({ feature: "lesson", nodeId: "f" });
  });
  it("retests the concept the student was originally stuck on once its root cause is fixed", () => {
    expect(nextStepAfter({ kind: "flaw", nodeId: "fractions", passed: true, target: "chain-rule" })).toEqual({ feature: "retest", nodeId: "chain-rule" });
    expect(nextStepAfter({ kind: "flaw", nodeId: "fractions", passed: false, target: "chain-rule" })).toEqual({ feature: "lesson", nodeId: "fractions" });
    expect(nextStepAfter({ kind: "flaw", nodeId: "f", passed: true, target: "f" })).toEqual({ feature: "review-scheduled", nodeId: "f" });
  });
});

describe("stepHref", () => {
  it("links to the feature page for the concept, carrying the original target", () => {
    expect(stepHref("m1", { feature: "lesson", nodeId: "fractions" }, "chain-rule")).toBe("/app/map/m1/lesson?node=fractions&target=chain-rule");
    expect(stepHref("m1", { feature: "review-scheduled", nodeId: "f" })).toBe("/app/map/m1?root=f");
    expect(stepHref("m1", { feature: "retest", nodeId: "chain-rule" }, "chain-rule")).toBe("/app/map/m1/rootcause?node=chain-rule");
  });
});
