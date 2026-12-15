import { describe, expect, it } from "vitest";
import { calc, chain } from "@/lib/graph/fixtures";
import type { Graph } from "@/lib/graph/types";
import { findRoot, nextStep, outcome, recordAnswer, startRun, type Answer, type RCState } from "./engine";

const wrong: Answer = { grade: "wrong", confidence: "unsure", repeatMisconception: false };
const right: Answer = { grade: "correct", confidence: "sure", repeatMisconception: false };

/** Answers whatever the engine asks with `pick(nodeId, followUp)` until it stops. Returns the asked sequence. */
function play(graph: Graph, s: RCState, pick: (id: string, followUp: boolean) => Answer) {
  const asked: string[] = [];
  for (let step = nextStep(s); step; step = nextStep(s)) {
    asked.push(step.followUp ? `${step.nodeId}?` : step.nodeId);
    s = recordAnswer(s, graph, step.nodeId, pick(step.nodeId, step.followUp));
  }
  return { s, asked };
}

describe("Root Cause engine", () => {
  it("digs down through confirmed gaps to the foundation that is missing", () => {
    const start = startRun(calc, "chainRule");
    const { s, asked } = play(calc, start, (id) => (id === "fractions" || id === "algebra" ? right : wrong));
    expect(asked).toEqual(["chainRule", "chainRule?", "derivative", "derivative?", "slope", "slope?", "fractions", "algebra"]);
    expect(s.results.slope).toBe("gap");
    expect(s.done).toBe(true);
    expect(s.root).toBe("slope");
  });

  it("treats a correct guess as only partly right and asks a follow-up", () => {
    const s = recordAnswer(startRun(calc, "chainRule"), calc, "chainRule", { grade: "correct", confidence: "guess", repeatMisconception: false });
    expect(nextStep(s)).toEqual({ nodeId: "chainRule", followUp: true });
  });

  it("calls a wrong answer fixed by the follow-up a slip, not a gap, and still checks underneath", () => {
    let s = recordAnswer(startRun(calc, "chainRule"), calc, "chainRule", wrong);
    s = recordAnswer(s, calc, "chainRule", right);
    expect(s.results.chainRule).toBe("shaky");
    expect(nextStep(s)).toEqual({ nodeId: "derivative", followUp: false });
  });

  it("never names a root cause from a slip alone; it reports the slip as a likely weak spot", () => {
    const { s } = play(calc, startRun(calc, "slope"), (id, f) => (id === "slope" && !f ? wrong : right));
    expect(s.root).toBeNull();
    expect(outcome(s, calc)).toEqual({ kind: "slip", nodeId: "slope" });
  });

  it("finds the fractions gap under a slope mistake that came from a fractions slip", () => {
    const { s, asked } = play(calc, startRun(calc, "slope"), (id, f) => (id === "slope" ? (f ? right : wrong) : wrong));
    expect(asked).toEqual(["slope", "slope?", "fractions", "fractions?"]);
    expect(s.root).toBe("fractions");
    expect(outcome(s, calc)).toEqual({ kind: "gap", nodeId: "fractions" });
  });

  it("treats two correct answers, one a guess, as uncertainty and never as a root cause", () => {
    for (const id of calc.nodes.map((n) => n.id)) {
      let s = recordAnswer(startRun(calc, id), calc, id, { grade: "correct", confidence: "guess", repeatMisconception: false });
      s = recordAnswer(s, calc, id, right);
      expect(s.done).toBe(true);
      expect(s.root).toBeNull();
      expect(outcome(s, calc)).toEqual({ kind: "unsure", nodeIds: [id] });
    }
  });

  it("skips the follow-up when the same misconception keeps coming back", () => {
    const s = recordAnswer(startRun(calc, "chainRule"), calc, "chainRule", { ...wrong, repeatMisconception: true });
    expect(s.results.chainRule).toBe("gap");
    expect(nextStep(s)).toEqual({ nodeId: "derivative", followUp: false });
  });

  it("flags a confident wrong answer", () => {
    const s = recordAnswer(startRun(calc, "chainRule"), calc, "chainRule", { grade: "wrong", confidence: "sure", repeatMisconception: false });
    expect(s.confidentMisconceptions).toEqual(["chainRule"]);
  });

  it("never asks about concepts recently shown to be understood", () => {
    const { asked } = play(calc, startRun(calc, "chainRule", { knownGreen: new Set(["fractions"]) }), () => wrong);
    expect(asked.some((a) => a.startsWith("fractions"))).toBe(false);
  });

  it("stops after 8 concepts on a very deep chain", () => {
    const g = chain(12);
    const { s } = play(g, startRun(g, "c11"), () => wrong);
    expect(s.tested).toBe(8);
    expect(s.done).toBe(true);
    expect(s.root).toBe("c4");
  });

  it("finishes straight away when the target is understood", () => {
    const s = recordAnswer(startRun(calc, "chainRule"), calc, "chainRule", right);
    expect(s.done).toBe(true);
    expect(s.root).toBeNull();
    expect(findRoot(s, calc)).toBeNull();
    expect(outcome(s, calc)).toEqual({ kind: "clear" });
  });
});
