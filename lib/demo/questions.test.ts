import { describe, expect, it } from "vitest";
import { demoGraph } from "./calculus";
import { demoQuestions } from "./questions";
import { demoRetest } from "./retest";
import { tidyMCQ, type MCQ } from "@/lib/rootcause/mcq";

const ids = demoGraph.nodes.map((n) => n.id).sort();
const pairs = (bank: Record<string, { main: MCQ; followUp: MCQ }>, kind: string) =>
  Object.entries(bank).flatMap(([id, d]) => [[`${id} ${kind} main`, d.main], [`${id} ${kind} follow-up`, d.followUp]] as const);

describe("demo question bank", () => {
  it("covers every concept in the sample map", () => {
    expect(Object.keys(demoQuestions).sort()).toEqual(ids);
  });
  it("has retest questions for every concept in the sample map", () => {
    expect(Object.keys(demoRetest).sort()).toEqual(ids);
  });
  it.each([...pairs(demoQuestions, "diagnosis"), ...pairs(demoRetest, "retest")])(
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
