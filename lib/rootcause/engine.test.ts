import { describe, expect, it } from "vitest";
import { calc, chain } from "@/lib/graph/fixtures";
import type { Graph } from "@/lib/graph/types";
import { findRoot, nextStep, recordAnswer, startRun, type Answer, type RCState } from "./engine";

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

  it("calls a wrong answer fixed by the follow-up a slip, not a gap", () => {
    let s = recordAnswer(startRun(calc, "chainRule"), calc, "chainRule", wrong);
    s = recordAnswer(s, calc, "chainRule", right);
    expect(s.results.chainRule).toBe("shaky");
    expect(s.done).toBe(true);
    expect(s.root).toBe("chainRule");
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
  });
});
