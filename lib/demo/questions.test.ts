import { describe, expect, it } from "vitest";
import { demoGraph } from "./calculus";
import { demoQuestions } from "./questions";
import { tidyMCQ } from "@/lib/rootcause/mcq";

describe("demo question bank", () => {
  it("covers every concept in the sample map", () => {
    expect(Object.keys(demoQuestions).sort()).toEqual(demoGraph.nodes.map((n) => n.id).sort());
  });
  it.each(Object.entries(demoQuestions).flatMap(([id, d]) => [[`${id} main`, d.main], [`${id} follow-up`, d.followUp]] as const))(
    "%s has one correct answer and a misconception on every wrong option",
    (_name, q) => {
      expect(q.options.filter((o) => o.correct)).toHaveLength(1);
      for (const o of q.options.filter((o) => !o.correct)) {
        expect(o.misconceptionTag).not.toBe("");
        expect(o.misconception).not.toBe("");
      }
      expect(tidyMCQ(q, "seed")).not.toBeNull();
    },
  );
});
