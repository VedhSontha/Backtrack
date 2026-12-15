import { describe, expect, it } from "vitest";
import { diagRound, finishRound } from "./round";

function memory() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

describe("diagnostic rounds", () => {
  it("starts every concept at round 0", () => {
    expect(diagRound(memory(), "map1", "slope")).toBe(0);
  });

  it("moves a finished concept to a new round, so a retest asks fresh questions", () => {
    const s = memory();
    finishRound(s, "map1", ["slope", "fractions"]);
    expect(diagRound(s, "map1", "slope")).toBe(1);
    expect(diagRound(s, "map1", "fractions")).toBe(1);
    expect(diagRound(s, "map1", "algebra")).toBe(0);
  });

  it("keeps the round while a run is unfinished, so a reload asks the same questions", () => {
    const s = memory();
    expect(diagRound(s, "map1", "slope")).toBe(diagRound(s, "map1", "slope"));
  });

  it("wraps after round 20, the most the server accepts", () => {
    const s = memory();
    for (let i = 0; i < 21; i++) finishRound(s, "map1", ["slope"]);
    expect(diagRound(s, "map1", "slope")).toBe(0);
  });

  it("works with no storage at all", () => {
    expect(diagRound(null, "map1", "slope")).toBe(0);
    expect(() => finishRound(null, "map1", ["slope"])).not.toThrow();
  });
});
