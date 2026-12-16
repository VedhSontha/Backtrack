import { describe, expect, it } from "vitest";
import { DiagnosticSchema, FlawSchema, lessonForNotes, mapForNotes, pilotForConcepts, reportForNotes, TeachReplySchema, xrayForConcepts } from "./schemas";

const notes = "[page 1]\nSolving equations";
const ids = new Set(["add", "divide", "solve"]);
const nodes = [...ids].map((id) => ({ id, name: id, pages: [1], fromNotes: true, summary: "An operation." }));
const link = (source: string, target: string) => ({ source, target, strength: 0.8 });
const links = [link("add", "solve"), link("divide", "solve")];
const graph = { title: "Equations", nodes, links };
const question = (prompt: string) => ({
  prompt,
  explanation: "Undo addition.",
  options: ["3", "-3", "7"].map((text, i) => ({ text, correct: i === 0, misconceptionTag: "", misconception: "" })),
});

describe("Gemini response integrity", () => {
  it("accepts an intact map and rejects broken references, self-links, duplicates, cycles and isolated nodes", () => {
    const schema = mapForNotes(notes);
    expect(schema.parse(graph)).toEqual(graph);
    for (const edge of [link("missing", "add"), link("divide", "absent"), link("add", "add"), links[0], link("solve", "add")]) {
      expect(schema.safeParse({ ...graph, links: [...links, edge] }).success).toBe(false);
    }
    expect(schema.safeParse({ ...graph, links: links.slice(1) }).success).toBe(false);
    expect(schema.safeParse({ ...graph, nodes: [...nodes, nodes[0]] }).success).toBe(false);
    expect(schema.safeParse({ ...graph, links: [{ ...links[0], strength: 1.1 }, links[1]] }).success).toBe(false);
    expect(schema.safeParse({ ...graph, nodes: nodes.map((n) => ({ ...n, pages: [2] })) }).success).toBe(false);
  });

  it("rejects overflows instead of silently cutting nodes, ids, algebra or links", () => {
    const schema = mapForNotes(notes);
    for (const id of ["", "a".repeat(41), "has spaces", "constructor"]) {
      const renamed = { ...nodes[0], id };
      expect(schema.safeParse({ ...graph, nodes: [renamed, ...nodes.slice(1)], links: [link(id, "solve"), links[1]] }).success).toBe(false);
    }
    const extra = Array.from({ length: 38 }, (_, i) => ({ ...nodes[0], id: "node-" + i }));
    expect(schema.safeParse({ ...graph, nodes: nodes.concat(extra), links: links.concat(extra.map((n) => link(n.id, "solve"))) }).success).toBe(false);
    expect(schema.safeParse({ ...graph, nodes: nodes.map((n) => ({ ...n, summary: "x+".repeat(120) + "1" })) }).success).toBe(false);
  });

  it("checks both diagnosis and review questions, including the follow-up", () => {
    const main = question("x + 2 = 5");
    const followUp = question("2 + x = 5");
    const schema = DiagnosticSchema;
    expect(schema.safeParse({ main, followUp }).success).toBe(true);
    expect(schema.safeParse({ main, followUp: main }).success).toBe(false);
    for (const text of [" 3 ", "", "a".repeat(201)]) {
      const options = followUp.options.map((o, i) => i === 1 ? { ...o, text } : o);
      expect(schema.safeParse({ main, followUp: { ...followUp, options } }).success).toBe(false);
    }
    for (const correct of [true, false]) {
      const options = main.options.map((o) => ({ ...o, correct }));
      expect(schema.safeParse({ main: { ...main, options }, followUp }).success).toBe(false);
    }
  });

  it("requires exactly three usable lesson checks and real citations", () => {
    const schema = lessonForNotes(notes);
    const check = [question("x+2=5"), question("x+3=6"), question("x+4=7")];
    const lesson = { keyIdea: "Undo addition.", explanation: "Subtract equally.", workedExample: "x = 5 - 2", cites: [1], check };
    expect(schema.parse(lesson)).toEqual(lesson);
    for (const bad of [[], check.slice(1), check.concat(check[0]), [check[1], check[1], check[2]], [...check.slice(1), { ...check[0], options: [] }]]) {
      expect(schema.safeParse({ ...lesson, check: bad }).success).toBe(false);
    }
    expect(schema.safeParse({ ...lesson, cites: [9] }).success).toBe(false);
  });

  it("requires useful Teach-Back replies, coherent grading and cited fixes", () => {
    expect(TeachReplySchema.safeParse({ reply: "  " }).success).toBe(false);
    expect(TeachReplySchema.safeParse({ reply: "Why subtract?" }).success).toBe(true);
    const schema = reportForNotes(notes);
    const wrong = [{ claim: "Add", fix: "Subtract", misconceptionTag: "add", page: 1 }];
    const report = { verdict: "wrong", summary: "Check the sign.", good: [], skipped: [], wrong };
    expect(schema.parse(report)).toEqual(report);
    expect(schema.safeParse({ ...report, wrong: [] }).success).toBe(false);
    expect(schema.safeParse({ ...report, verdict: "correct" }).success).toBe(false);
    expect(schema.safeParse({ ...report, wrong: [{ ...wrong[0], page: 12 }] }).success).toBe(false);
  });

  it("requires one or two flaws with actual corrections and preserves step positions", () => {
    const step = { text: "x+2=5", flawed: false, fix: "", misconception: "", misconceptionTag: "" };
    const flaw = { ...step, text: "x=5+2", fix: "x=5-2", misconception: "Wrong sign", flawed: true };
    const test = (...steps: typeof step[]) => FlawSchema.safeParse({ problem: "Solve", steps }).success;
    expect(test(step, flaw, step, step)).toBe(true);
    expect(test(step, step, step, step)).toBe(false);
    expect(test(step, flaw, flaw, flaw)).toBe(false);
    expect(test(step, { ...flaw, fix: "" }, step, step)).toBe(false);
    expect(test(...Array(8).fill(step), flaw)).toBe(false);
  });

  it("does not turn an invalid X-Ray index into an all-correct verdict", () => {
    const schema = xrayForConcepts(ids);
    const xray = { readable: true, lines: ["x+2=5", "x=5+2"], brokenLine: 1, nodeId: "solve", misconceptionTag: "sign",
      misconception: "Added", explanation: "Subtract instead.", correctedLine: "x=5-2" };
    expect(schema.parse(xray)).toEqual(xray);
    for (const patch of [{ lines: [] }, { lines: Array(21).fill("x") }, { brokenLine: 2 }, { brokenLine: -2 }, { correctedLine: "" }, { nodeId: "unknown" }]) {
      expect(schema.safeParse({ ...xray, ...patch }).success).toBe(false);
    }
    expect(schema.safeParse({ ...xray, readable: false, lines: [], brokenLine: -1, nodeId: "" }).success).toBe(true);
    expect(schema.safeParse({ ...xray, readable: false }).success).toBe(false);
  });

  it("checks all six pilot pairs, answer positions and concept ids without slicing", () => {
    const schema = pilotForConcepts(ids);
    const item = (prompt: string) => ({ prompt, options: ["A", "B", "C", "D"], answer: 3 });
    const pairs = Array.from({ length: 6 }, (_, i) => ({ nodeId: nodes[i % 3].id, a: item("A" + i), b: item("B" + i) }));
    expect(schema.parse({ pairs })).toEqual({ pairs });
    expect(schema.safeParse({ pairs: pairs.slice(1) }).success).toBe(false);
    expect(schema.safeParse({ pairs: [...pairs, pairs[0]] }).success).toBe(false);
    const first = pairs[0];
    for (const patch of [{ nodeId: "absent" }, { a: first.b }, { a: { ...first.a, answer: 4 } },
      { a: { ...first.a, options: ["A", "B", "b ", "D"] } }, { b: { ...first.b, options: ["a", "b", "c", "d", "e"] } }]) {
      expect(schema.safeParse({ pairs: [{ ...first, ...patch }, ...pairs.slice(1)] }).success).toBe(false);
    }
  });
});
