import { describe, expect, it } from "vitest";
import { summarizeChecks } from "./checks";

describe("summarizeChecks", () => {
  it("counts a right answer marked 'Not sure' as right, but not as sure", () => {
    expect(summarizeChecks([{ correct: true, confidence: "sure" }, { correct: true, confidence: "unsure" }])).toEqual({ total: 2, right: 2, sure: 1, passed: true });
  });

  it("doesn't pass a lesson on a lucky guess", () => {
    expect(summarizeChecks([{ correct: true, confidence: "guess" }, { correct: true, confidence: "sure" }])).toEqual({ total: 2, right: 2, sure: 1, passed: false });
  });

  it("passes three checks with two right and no guessing", () => {
    expect(summarizeChecks([{ correct: true, confidence: "unsure" }, { correct: false, confidence: "sure" }, { correct: true, confidence: "sure" }])).toEqual({ total: 3, right: 2, sure: 1, passed: true });
  });

  it("counts a confident wrong answer as neither right nor sure", () => {
    expect(summarizeChecks([{ correct: false, confidence: "sure" }, { correct: false, confidence: "sure" }])).toEqual({ total: 2, right: 0, sure: 0, passed: false });
  });
});
