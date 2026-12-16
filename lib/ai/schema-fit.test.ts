import { describe, expect, it } from "vitest";
import { z } from "zod";
import { forGemini } from "./schema-fit";
import { DiagnosticSchema, FlawSchema, LessonSchema, MapSchema, PilotTestsSchema, TeachReplySchema, TeachReportSchema, XraySchema } from "./schemas";

type Json = Record<string, unknown>;
const full = (s: z.ZodType) => z.toJSONSchema(s, { target: "draft-7" }) as Json;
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
    for (const s of [MapSchema, DiagnosticSchema, LessonSchema, TeachReplySchema, TeachReportSchema, FlawSchema, XraySchema, PilotTestsSchema]) {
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
    expect(String(((g.properties as Json).nodes as Json).description)).toContain("3 to 40 items");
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
