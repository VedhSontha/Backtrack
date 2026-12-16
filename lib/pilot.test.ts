import { describe, expect, it } from "vitest";
import { nextLabel, pilotCode, pilotSummary, scoreTest, shuffleQuiz, toCSV, weakestNode, type PilotMCQ, type RunLite } from "./pilot";

const q = (id: string, nodeId: string, answer = 0): PilotMCQ => ({ id, nodeId, prompt: `Q ${id}`, options: ["a", "b", "c", "d"], answer });
const test6 = ["1", "2", "3", "4", "5", "6"].map((id, i) => q(id, i < 3 ? "slope" : "fractions"));

describe("shuffleQuiz", () => {
  // An AI draft often puts the right answer first; participants must not be able to spot that.
  const drafted = test6.map((x) => ({ ...x, options: [`right ${x.id}`, `wrong ${x.id}a`, `wrong ${x.id}b`, `wrong ${x.id}c`], answer: 0 }));

  it("keeps the answer key pointing at each question's right option", () => {
    for (const x of shuffleQuiz(drafted, "pilot-a")) expect(x.options[x.answer]).toBe(`right ${x.id}`);
  });

  it("keeps each question's options, prompt and concept", () => {
    shuffleQuiz(drafted, "pilot-a").forEach((x, i) => {
      expect(x.options.slice().sort()).toEqual(drafted[i].options.slice().sort());
      expect([x.id, x.nodeId, x.prompt]).toEqual([drafted[i].id, drafted[i].nodeId, drafted[i].prompt]);
    });
  });

  it("spreads the right answers: no position holds more than two of six", () => {
    for (const seed of ["pilot-a", "pilot-b", "x"]) {
      const at = [0, 0, 0, 0];
      for (const x of shuffleQuiz(drafted, seed)) at[x.answer]++;
      expect(Math.max(...at)).toBeLessThanOrEqual(2);
    }
  });

  it("works on questions with fewer than four options", () => {
    const three = drafted.map((x) => ({ ...x, options: x.options.slice(0, 3) }));
    for (const x of shuffleQuiz(three, "s")) {
      expect(x.options).toHaveLength(3);
      expect(x.options[x.answer]).toBe(`right ${x.id}`);
    }
  });
});

describe("scoreTest", () => {
  it("scores 4 of 6 as 67%", () => {
    expect(scoreTest(test6, { "1": 0, "2": 0, "3": 1, "4": 0, "5": 0, "6": 2 })).toEqual({ correct: 4, total: 6, pct: 67 });
  });
  it("counts unanswered questions as wrong", () => {
    expect(scoreTest(test6, {})).toEqual({ correct: 0, total: 6, pct: 0 });
  });
});

describe("nextLabel", () => {
  it("gives the next free P-number", () => {
    expect(nextLabel([])).toBe("P1");
    expect(nextLabel(["P1", "P2"])).toBe("P3");
    expect(nextLabel(["P1", "P3"])).toBe("P4");
  });
});

describe("weakestNode", () => {
  it("picks the concept with the most wrong answers", () => {
    expect(weakestNode(test6, { "1": 0, "2": 0, "3": 0, "4": 1, "5": 0, "6": 0 }, { slope: 2, fractions: 0 })).toBe("fractions");
  });
  it("names no weak concept after a perfect pre-test", () => {
    expect(weakestNode(test6, { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0 }, { slope: 2, fractions: 0 })).toBeNull();
  });
  it("breaks ties by the more foundational concept", () => {
    expect(weakestNode(test6, { "1": 1, "4": 1, "2": 0, "3": 0, "5": 0, "6": 0 }, { slope: 2, fractions: 0 })).toBe("fractions");
  });
});

const run = (label: string, pre: number | null, post: number | null): RunLite => ({
  participant_label: label,
  pre: pre === null ? null : { correct: pre, total: 6, pct: Math.round((pre / 6) * 100) },
  post: post === null ? null : { correct: post, total: 6, pct: Math.round((post / 6) * 100) },
  root_name: "Slope",
  confident_misconceptions: [],
  feedback: null,
  completed_at: post === null ? null : "2026-12-17T10:00:00Z",
});

describe("pilotSummary", () => {
  it("counts improved, same and worse, and leaves unfinished runs out of the averages", () => {
    const s = pilotSummary([run("P1", 2, 5), run("P2", 3, 3), run("P3", 4, 3), run("P4", 1, null)]);
    expect(s).toEqual({ n: 4, completed: 3, avgPre: 50, avgPost: 61, avgChange: 11, improved: 1, same: 1, worse: 1 });
  });
  it("handles no completed runs", () => {
    expect(pilotSummary([run("P1", 2, null)])).toMatchObject({ n: 1, completed: 0, avgPre: 0, avgChange: 0 });
  });
});

describe("toCSV", () => {
  it("escapes quotes, commas and newlines", () => {
    const r = { ...run("P1", 2, 4), feedback: { diagnosis: "partly" as const, comment: 'Good, but "slow"\nok' } };
    const csv = toCSV([r]);
    expect(csv.split("\n")[0]).toBe("participant,pre_correct,pre_total,pre_pct,post_correct,post_total,post_pct,change_pct,root_cause,confident_misconceptions,diagnosis_right,comment,completed");
    expect(csv).toContain('"Good, but ""slow""\nok"');
    expect(csv).toContain("P1,2,6,33,4,6,67,34,Slope,,partly,");
  });
});

describe("pilotCode", () => {
  it("makes a 6-character code without look-alike characters", () => {
    const c = pilotCode(() => 0.5);
    expect(c).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });
});
