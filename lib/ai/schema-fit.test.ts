import { describe, expect, it } from "vitest";
import { z } from "zod";
import { fitToSchema, forGemini } from "./schema-fit";
import { DiagnosticSchema, FlawSchema, LessonSchema, MapSchema, PilotTestsSchema, TeachReportSchema, XraySchema } from "./schemas";

type Json = Record<string, unknown>;
const full = (s: z.ZodType) => z.toJSONSchema(s, { target: "draft-7" }) as Json;
// Same shape as a pilot quiz item: answer options plus the index of the right one.
const Quiz = z.object({ prompt: z.string().max(400), options: z.array(z.string().max(160)).length(4), answer: z.number().int().min(0).max(3) });
const LIMITS = ["maxLength", "minLength", "maxItems", "minItems", "minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum"];

function keysIn(o: unknown, found = new Set<string>()): Set<string> {
  if (o && typeof o === "object") {
    for (const [k, v] of Object.entries(o)) {
      found.add(k);
      keysIn(v, found);
    }
  }
  return found;
}

describe("forGemini (the answer format sent to Gemini)", () => {
  // Breaks if any length, count or range limit reaches Gemini, which rejects them as "too many states".
  it("drops every length, count and range limit, at every depth, for every schema", () => {
    for (const s of [MapSchema, DiagnosticSchema, LessonSchema, TeachReportSchema, FlawSchema, XraySchema, PilotTestsSchema]) {
      const sent = keysIn(forGemini(full(s)));
      for (const k of LIMITS) expect(sent.has(k), k).toBe(false);
    }
  });

  // Breaks if loosening the format also loses the shape Gemini must fill in.
  it("keeps types, fields, required lists, choices and descriptions", () => {
    const g = forGemini(full(MapSchema)) as Json;
    const node = ((g.properties as Json).nodes as Json).items as Json;
    expect((node.properties as Json).summary).toMatchObject({ type: "string" });
    expect(node.required).toEqual(["id", "name", "summary", "pages", "fromNotes"]);
    expect(String(((node.properties as Json).summary as Json).description)).toContain("one or two plain sentences");
    const report = forGemini(full(TeachReportSchema)) as Json;
    expect(((report.properties as Json).verdict as Json).enum).toEqual(["correct", "partial", "wrong"]);
  });

  // Breaks if the limits vanish without a trace, so Gemini no longer knows how long or how many.
  it("puts the limits into the description in words, skipping zod's built-in whole-number range", () => {
    const g = forGemini(full(MapSchema)) as Json;
    const node = ((g.properties as Json).nodes as Json).items as Json;
    expect(String(((node.properties as Json).summary as Json).description)).toContain("at most 240 characters");
    expect(String(((g.properties as Json).nodes as Json).description)).toContain("3 to 45 items");
    const pages = (node.properties as Json).pages as Json;
    expect(String(pages.description)).toContain("at most 6 items");
    expect(JSON.stringify(g)).not.toContain("9007199254740991");
    const lesson = forGemini(full(LessonSchema)) as Json;
    expect(String(((lesson.properties as Json).check as Json).description)).toContain("exactly 3 items");
  });

  it("doesn't change the schema it was given", () => {
    const original = full(MapSchema);
    const copy = JSON.parse(JSON.stringify(original));
    forGemini(original);
    expect(original).toEqual(copy);
  });
});

describe("fitToSchema (tidying Gemini's answer before it is checked)", () => {
  const mapSchema = full(MapSchema);
  const node = (i: number, extra: Json = {}) => ({ id: `c${i}`, name: `Concept ${i}`, summary: "Short.", pages: [1], fromNotes: true, ...extra });

  // Breaks if an over-long text makes a whole map fail instead of being shortened.
  it("shortens over-long text at a word, ending with an ellipsis, within the limit", () => {
    const long = "word ".repeat(80).trim();
    const out = fitToSchema({ title: "T", nodes: [node(1, { summary: long }), node(2), node(3)], links: [] }, mapSchema) as Json;
    const s = ((out.nodes as Json[])[0].summary as string);
    expect(s.length).toBeLessThanOrEqual(240);
    expect(s.endsWith("…")).toBe(true);
    expect(s.slice(0, -1).endsWith("word")).toBe(true);
  });

  // Breaks if too many concepts, links or pages make the map fail instead of being cut down.
  it("cuts over-long lists down to their limit", () => {
    const nodes = Array.from({ length: 50 }, (_, i) => node(i, { pages: [1, 2, 3, 4, 5, 6, 7, 8] }));
    const out = fitToSchema({ title: "T", nodes, links: [] }, mapSchema) as Json;
    expect((out.nodes as Json[]).length).toBe(45);
    expect(((out.nodes as Json[])[0].pages as number[]).length).toBe(6);
  });

  // Breaks if cutting a list could drop the right answer or the planted mistake.
  it("never cuts answer options, worked steps or transcribed lines", () => {
    const options = ["a", "b", "c", "d", "e"];
    const out = fitToSchema({ prompt: "p", options, answer: 4 }, full(Quiz)) as Json;
    expect(out.options).toEqual(options);
  });

  // Breaks if a slightly-off weight fails the map, or if a wrong answer index is quietly "fixed".
  it("clamps fractional numbers into range but leaves whole numbers (indexes) alone", () => {
    const out = fitToSchema({ title: "T", nodes: [node(1), node(2), node(3)], links: [{ source: "c1", target: "c2", strength: 1.4 }] }, mapSchema) as Json;
    expect((out.links as Json[])[0].strength).toBe(1);
    const review = fitToSchema({ prompt: "p", options: ["a", "b", "c", "d"], answer: 7 }, full(Quiz)) as Json;
    expect(review.answer).toBe(7);
  });

  it("leaves an answer that already fits untouched", () => {
    const ok = { title: "T", nodes: [node(1), node(2), node(3)], links: [{ source: "c1", target: "c2", strength: 0.6 }] };
    expect(fitToSchema(ok, mapSchema)).toEqual(ok);
  });

  // Breaks if a too-big but usable map from Gemini still fails validation after tidying.
  it("turns a too-big map into one that passes the full check", () => {
    const nodes = Array.from({ length: 52 }, (_, i) => node(i, { summary: "x".repeat(300), pages: [1, 2, 3, 4, 5, 6, 7] }));
    const links = Array.from({ length: 130 }, (_, i) => ({ source: `c${i % 52}`, target: `c${(i + 1) % 52}`, strength: 1.2 }));
    const raw = { title: "A title that is far too long for the limit and keeps going on and on and on and on", nodes, links };
    expect(MapSchema.safeParse(raw).success).toBe(false);
    expect(MapSchema.safeParse(fitToSchema(raw, mapSchema)).success).toBe(true);
  });
});
