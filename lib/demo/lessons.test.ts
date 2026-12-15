import { describe, expect, it } from "vitest";
import { LessonSchema } from "@/lib/ai/schemas";
import { demoGraph } from "./calculus";
import { demoLessons } from "./lessons";
import { demoQuestions } from "./questions";

describe("sample lessons for the public demo", () => {
  it("has a lesson for every concept on the sample map", () => {
    expect(Object.keys(demoLessons).sort()).toEqual(demoGraph.nodes.map((n) => n.id).sort());
  });

  for (const [id, l] of Object.entries(demoLessons)) {
    it(`${id}: two checks, each with exactly one right answer and a named misconception on every wrong one`, () => {
      expect(l.check).toHaveLength(2);
      for (const c of l.check) {
        expect(c.options.filter((o) => o.correct)).toHaveLength(1);
        for (const o of c.options.filter((x) => !x.correct)) expect(o.misconceptionTag && o.misconception).toBeTruthy();
      }
      // Same fields and limits as an AI-written lesson, apart from the number of checks.
      expect(LessonSchema.omit({ check: true }).safeParse(l).success).toBe(true);
    });

    it(`${id}: checks are new questions, not the diagnostic ones`, () => {
      const asked = [demoQuestions[id]?.main.prompt, demoQuestions[id]?.followUp.prompt];
      for (const c of l.check) expect(asked).not.toContain(c.prompt);
    });
  }

  it("never claims to cite the student's notes", () => {
    for (const l of Object.values(demoLessons)) expect(l.cites).toEqual([]);
  });
});
