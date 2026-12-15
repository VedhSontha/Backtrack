import { describe, expect, it } from "vitest";
import { canFinish, MAX_TURNS, mustFinish, trimTurns } from "./teachback";

const t = (n: number) => Array.from({ length: n }, (_, i) => ({ role: i % 2 ? ("classmate" as const) : ("student" as const), text: `t${i}` }));

describe("teach-back pacing", () => {
  it("offers Finish after the classmate has asked at least two follow-ups", () => {
    expect(canFinish(t(3))).toBe(false); // student, classmate, student
    expect(canFinish(t(5))).toBe(true); // two classmate turns
  });
  it("forces the report after the turn limit", () => {
    expect(mustFinish(t(MAX_TURNS))).toBe(true);
    expect(mustFinish(t(MAX_TURNS - 1))).toBe(false);
  });
  it("drops empty turns and caps each turn's length", () => {
    const out = trimTurns([{ role: "student", text: "  " }, { role: "student", text: "x".repeat(5000) }]);
    expect(out).toHaveLength(1);
    expect(out[0].text.length).toBe(2000);
  });
});
