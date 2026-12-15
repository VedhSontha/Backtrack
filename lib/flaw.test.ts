import { describe, expect, it } from "vitest";
import { flawPassed, scorePicks } from "./flaw";

describe("scorePicks", () => {
  it("splits picks into hits, misses and false alarms", () => {
    expect(scorePicks(["s2", "s4"], ["s2", "s5"])).toEqual({ hits: ["s2"], misses: ["s5"], falsePicks: ["s4"] });
  });
  it("ignores duplicate picks", () => {
    expect(scorePicks(["s2", "s2"], ["s2"])).toEqual({ hits: ["s2"], misses: [], falsePicks: [] });
  });
});

describe("flawPassed", () => {
  it("passes only when every flaw is found with no false alarms", () => {
    expect(flawPassed({ hits: ["a"], misses: [], falsePicks: [] })).toBe(true);
    expect(flawPassed({ hits: ["a"], misses: ["b"], falsePicks: [] })).toBe(false);
    expect(flawPassed({ hits: ["a"], misses: [], falsePicks: ["c"] })).toBe(false);
  });
});
