import { z } from "zod";
import { sanitizeGraph } from "@/lib/graph/dag";

// These checks run on fresh and cached responses. Leave the original maths, names and answers intact.
const text = (max: number) => z.string().max(max).refine((s) => s.trim().length > 0, "Provide non-empty text.");
const distinct = (values: string[]) =>
  new Set(values.map((s) => s.trim().replace(/\s+/g, " ").toLowerCase())).size === values.length;

function pagesIn(notes: string) {
  const pages = new Set([...notes.matchAll(/^\[page (\d+)\]/gm)].map((m) => Number(m[1])));
  return (page: number) => page > 0 && pages.has(page);
}

const MapFields = z.object({
  title: text(80),
  nodes: z
    .array(
      z.object({
        id: text(40).refine((id) => /^[\p{L}\p{N}][\p{L}\p{N}\p{M}_-]*$/u.test(id) && !(id in Object.prototype), "Use a short slug such as chain-rule.").describe("short lowercase slug, e.g. chain-rule"),
        name: text(60),
        summary: text(240).describe("one or two plain sentences a student would understand"),
        pages: z.array(z.number().int()).max(6).describe("page numbers from the [page n] markers where this is explained; empty if not in the notes"),
        fromNotes: z.boolean().describe("false for a prerequisite the notes assume but never explain"),
      }),
    )
    .min(3)
    .max(40),
  links: z
    .array(
      z.object({
        source: z.string().describe("id of the concept you must understand FIRST"),
        target: z.string().describe("id of the concept that builds on it"),
        strength: z.number().min(0).max(1).describe("how essential the prerequisite is, 0 to 1"),
      }),
    )
    .max(120),
});

// Repair only well-typed graphs. Never merge concepts or manufacture edges.
// The caller runs mapForNotes again before using or caching this candidate.
export function repairMap(value: unknown) {
  const parsed = MapFields.safeParse(value);
  if (!parsed.success) return value;
  const graph = sanitizeGraph(parsed.data);
  if (graph.nodes.length !== parsed.data.nodes.length) return value;
  return { ...parsed.data, links: graph.links };
}

export const MapSchema = MapFields.superRefine((map, ctx) => {
  // Reject relationships that the graph renderer would otherwise have to drop or repair.
  const graph = sanitizeGraph(map);
  if (graph.nodes.length !== map.nodes.length) ctx.addIssue({ code: "custom", path: ["nodes"], message: "Use a unique id for each concept." });
  if (graph.links.length !== map.links.length) ctx.addIssue({ code: "custom", path: ["links"], message: "Use only existing node ids. Remove duplicate links, self-links and cycles." });
  const linked = new Set(graph.links.flatMap((l) => [l.source, l.target]));
  if (graph.nodes.some((n) => !linked.has(n.id))) ctx.addIssue({ code: "custom", path: ["links"], message: "Connect each concept to at least one other concept." });
});
export type MapOut = z.infer<typeof MapSchema>;

export function mapForNotes(notes: string) {
  const exists = pagesIn(notes);
  return MapSchema.refine((m) => m.nodes.every((n) => n.fromNotes ? n.pages.every(exists) : !n.pages.length),
    "Use only given page numbers and leave pages empty for concepts outside the notes.");
}

const Option = z.object({
  text: text(200),
  correct: z.boolean(),
  misconceptionTag: z.string().max(40).describe("short kebab-case tag naming the misconception this wrong option reveals; empty for the correct option"),
  misconception: z.string().max(200).describe("one sentence describing the mistaken belief behind this option; empty for the correct option"),
});
const MCQ = z.object({
  prompt: text(400),
  options: z.array(Option).min(3).max(4)
    .refine((items) => items.filter((o) => o.correct).length === 1, "Mark exactly one option correct.")
    .refine((items) => distinct(items.map((o) => o.text)), "Give distinct answer options."),
  explanation: text(400).describe("why the correct answer is right, in plain words"),
});
export type MCQOut = z.infer<typeof MCQ>;

/** Two diagnostic questions on one concept: the main one and a follow-up from a different angle. */
export const DiagnosticSchema = z.object({ main: MCQ, followUp: MCQ })
  .refine(({ main, followUp }) => distinct([main.prompt, followUp.prompt]), "Use a different follow-up question.");

export const LessonSchema = z.object({
  keyIdea: text(200).describe("the one sentence to remember"),
  explanation: text(1400).describe("2-4 short paragraphs separated by blank lines, plain words, builds from what the student already knows"),
  workedExample: text(900).describe("a step-by-step worked example, one step per line"),
  cites: z.array(z.number().int()).max(6).describe("pages of the student's notes this lesson draws on"),
  check: z.array(MCQ).length(3).refine((items) => distinct(items.map((q) => q.prompt)), "Give three different questions.").describe("three quick check questions, easy to medium"),
});
export type LessonOut = z.infer<typeof LessonSchema>;

export function lessonForNotes(notes: string) {
  const exists = pagesIn(notes);
  return LessonSchema.refine((l) => l.cites.every(exists), "Only cite given page numbers. Use [] when there are none.");
}

export const TeachReplySchema = z.object({
  reply: text(500).describe("the classmate's next message: one short question or reaction"),
});

export const TeachReportSchema = z.object({
  good: z.array(text(200)).max(5).describe("things the student explained correctly"),
  skipped: z.array(text(200)).max(5).describe("important parts they left out"),
  wrong: z
    .array(
      z.object({
        claim: text(240).describe("what the student said that is wrong"),
        fix: text(300).describe("the correct idea, kindly"),
        misconceptionTag: z.string().max(40),
        page: z.number().int().describe("page of the notes that explains it, or 0"),
      }),
    )
    .max(5),
  verdict: z.enum(["correct", "partial", "wrong"]).describe("correct = sound and complete enough to teach a classmate; partial = right idea with gaps; wrong = a core misconception"),
  summary: text(300).describe("one or two encouraging, honest sentences"),
}).refine((r) => r.verdict === "partial" || (r.verdict === "correct" ? !r.wrong.length : r.wrong.length > 0),
  "A wrong verdict needs a specific incorrect claim and correction. A correct verdict cannot list incorrect claims.");
export type TeachReport = z.infer<typeof TeachReportSchema>;

export function reportForNotes(notes: string) {
  const exists = pagesIn(notes);
  return TeachReportSchema.refine((r) => r.wrong.every((w) => w.page === 0 || exists(w.page)), "Use only given page numbers, or 0 if none.");
}

export const FlawSchema = z.object({
  problem: text(500),
  steps: z
    .array(
      z.object({
        text: text(300),
        flawed: z.boolean(),
        misconceptionTag: z.string().max(40).describe("empty for a correct step"),
        misconception: z.string().max(200).describe("the mistaken belief behind a flawed step; empty for a correct step"),
        fix: z.string().max(300).describe("the corrected step; empty for a correct step"),
      }),
    )
    .min(4)
    .max(8)
    .refine((steps) => {
      const mistakes = steps.filter((s) => s.flawed);
      return mistakes.length >= 1 && mistakes.length <= 2 && mistakes.every((s) => s.fix.trim() && s.misconception.trim() && s.fix.trim() !== s.text.trim());
    }, "Plant one or two mistakes. For each give the misconception and a corrected step different from the original."),
});

export const XraySchema = z.object({
  readable: z.boolean().describe("false if the photo has no legible working"),
  lines: z.array(z.string().max(300)).max(20).describe("the student's working, transcribed line by line"),
  brokenLine: z.number().int().describe("index (0-based) of the first line where the reasoning goes wrong, or -1 if it is all correct"),
  nodeId: z.string().max(60).describe("id of the concept from the list that the mistake is really about, or empty if none fits"),
  misconceptionTag: z.string().max(40),
  misconception: z.string().max(240).describe("the mistaken belief that explains the error"),
  explanation: z.string().max(600).describe("why that line is wrong, in plain words"),
  correctedLine: z.string().max(300),
}).refine((x) => {
  // An unreadable photo must never create a misconception in the student's history.
  if (!x.readable) return x.brokenLine === -1 && !x.nodeId;
  if (!x.lines.length || x.lines.some((line) => !line.trim())) return false;
  if (x.brokenLine === -1) return true;
  return x.brokenLine >= 0 && x.brokenLine < x.lines.length && !!x.correctedLine.trim() && !!x.explanation.trim();
}, "For unreadable work use -1 and an empty nodeId. Otherwise transcribe each line, using -1 for correct work or a zero-based error index with a correction and explanation.");
export type XrayOut = z.infer<typeof XraySchema>;

export function xrayForConcepts(ids: Set<string>) {
  return XraySchema.refine((x) => !x.nodeId || ids.has(x.nodeId), "Use an exact concept id from the list or an empty string.");
}

const PilotItem = z.object({
  prompt: text(400),
  options: z.array(text(160)).length(4).refine(distinct, "Give four distinct answer options."),
  answer: z.number().int().min(0).max(3).describe("index of the single correct option"),
});
export const PilotTestsSchema = z.object({
  pairs: z
    .array(
      z.object({
        nodeId: z.string().max(60).describe("id of the concept this pair tests, exactly as listed"),
        a: PilotItem.describe("question for test A"),
        b: PilotItem.describe("a different question of the same difficulty on the same idea, for test B"),
      }),
    )
    .length(6)
    .refine((pairs) => distinct(pairs.flatMap((p) => [p.a.prompt, p.b.prompt])), "Use different questions for all twelve prompts."),
});

export function pilotForConcepts(ids: Set<string>) {
  return PilotTestsSchema.refine((test) => test.pairs.every((p) => ids.has(p.nodeId)), "All six pairs must use exact concept ids from the list.");
}
