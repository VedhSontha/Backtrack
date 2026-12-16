import { describe, expect, it } from "vitest";
import type { MCQ } from "@/lib/rootcause/mcq";
import { demoGraph } from "./calculus";
import { demoLessons } from "./lessons";
import { demoQuestions } from "./questions";
import { retestDiagnostic, sampleDiagnostic, sampleLesson } from "./try";

const ids = demoGraph.nodes.map((n) => n.id);
const rightText = (q: MCQ) => q.options.find((o) => o.correct)?.text;
/** The numbers in a question, so "same question with the numbers changed" can be told from "same numbers". */
const numbers = (s: string) => (s.match(/\d+(\.\d+)?/g) ?? []).sort().join(",");

// A judge who always taps the same letter must not pass. Checked for every letter, on what /try shows.
describe("public demo answers can't be guessed from their position", () => {
  const shown: Record<string, MCQ[]> = {
    "lesson checks": ids.flatMap((id) => sampleLesson(id).check),
    "diagnosis questions": ids.flatMap((id) => [sampleDiagnostic(id).main, sampleDiagnostic(id).followUp]),
    "retest questions": ids.flatMap((id) => [retestDiagnostic(id).main, retestDiagnostic(id).followUp]),
  };
  for (const [label, qs] of Object.entries(shown))
    it(`${label}: always picking the same letter gets at most half right`, () => {
      for (const pos of [0, 1, 2, 3]) expect(qs.filter((q) => q.options[pos]?.correct).length).toBeLessThanOrEqual(qs.length / 2);
    });

  it("shuffling a lesson check keeps the same options and the same right answer", () => {
    for (const id of ids)
      sampleLesson(id).check.forEach((c, i) => {
        const original = demoLessons[id].check[i];
        expect(c.prompt).toBe(original.prompt);
        expect(rightText(c)).toBe(rightText(original));
        expect(c.options.map((o) => o.text).sort()).toEqual(original.options.map((o) => o.text).sort());
      });
  });
});

describe("public demo retest", () => {
  it("never asks a question the student already saw in the diagnosis or the lesson", () => {
    const seen = new Set(ids.flatMap((id) => [demoQuestions[id].main.prompt, demoQuestions[id].followUp.prompt, ...demoLessons[id].check.map((c) => c.prompt)]));
    for (const id of ids) {
      const r = retestDiagnostic(id);
      expect(seen.has(r.main.prompt), `${id} retest repeats: ${r.main.prompt}`).toBe(false);
      expect(seen.has(r.followUp.prompt), `${id} retest repeats: ${r.followUp.prompt}`).toBe(false);
    }
  });

  it("uses new numbers, not the ones from that concept's diagnosis or lesson", () => {
    for (const id of ids) {
      const before = [demoQuestions[id].main, demoQuestions[id].followUp, ...demoLessons[id].check].map((x) => numbers(x.prompt)).filter(Boolean);
      const r = retestDiagnostic(id);
      for (const x of [r.main, r.followUp]) if (numbers(x.prompt)) expect(before, `${id}: ${x.prompt}`).not.toContain(numbers(x.prompt));
    }
  });

  it("asks two different questions on each concept", () => {
    for (const id of ids) expect(retestDiagnostic(id).main.prompt).not.toBe(retestDiagnostic(id).followUp.prompt);
  });
});
