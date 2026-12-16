import { describe, expect, it } from "vitest";
import { calc } from "@/lib/graph/fixtures";
import { masteryCounts, nextMove, studyFocus } from "./focus";

describe("studyFocus", () => {
  it("prioritises an established gap in a different subject over a new upload", () => {
    const maps = [{ graph: calc, mastery: {} }, { graph: calc, mastery: { slope: "gap" } }] as const;
    expect(studyFocus([...maps]).map).toBe(maps[1]);
    expect(studyFocus([])).toEqual({ map: null, move: { kind: "upload" } });
  });

  it("favours the gap that opens more concepts and keeps the newest map for ties", () => {
    const least = { graph: calc, mastery: { chainRule: "gap" as const } };
    const most = { graph: calc, mastery: { slope: "gap" as const, algebra: "green" as const } };
    expect(studyFocus([least, most, { ...most }]).map).toBe(most);
  });
});

describe("nextMove", () => {
  it("teaches the most foundational gap first", () => {
    expect(nextMove(calc, { slope: "gap", derivative: "gap" })).toMatchObject({ kind: "lesson", nodeId: "slope" });
  });
  it("says how many concepts fixing that gap opens up", () => {
    expect(nextMove(calc, { slope: "gap", algebra: "green" })).toEqual({ kind: "lesson", nodeId: "slope", unlocks: 2 });
  });
  it("asks for a teach-back on a shaky concept when there are no gaps", () => {
    expect(nextMove(calc, { slope: "green", derivative: "amber" })).toMatchObject({ kind: "teachback", nodeId: "derivative" });
  });
  it("starts a diagnosis from the most advanced untested concept", () => {
    expect(nextMove(calc, {})).toMatchObject({ kind: "diagnose", nodeId: "chainRule" });
  });
  it("is done when everything is understood", () => {
    const all = Object.fromEntries(calc.nodes.map((n) => [n.id, "green" as const]));
    expect(nextMove(calc, all)).toEqual({ kind: "done" });
  });
  it("asks for notes when there is no map", () => {
    expect(nextMove(null, {})).toEqual({ kind: "upload" });
  });
});

describe("masteryCounts", () => {
  it("counts every concept once, untested included", () => {
    expect(masteryCounts(calc, { slope: "green", derivative: "gap" })).toEqual({ green: 1, amber: 0, gap: 1, untested: calc.nodes.length - 2, total: calc.nodes.length });
  });
});
