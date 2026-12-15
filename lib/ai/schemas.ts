import { z } from "zod";

export const MapSchema = z.object({
  title: z.string().max(80),
  nodes: z
    .array(
      z.object({
        id: z.string().max(40).describe("short lowercase slug, e.g. chain-rule"),
        name: z.string().max(60),
        summary: z.string().max(240).describe("one or two plain sentences a student would understand"),
        pages: z.array(z.number().int()).max(6).describe("page numbers from the [page n] markers where this is explained; empty if not in the notes"),
        fromNotes: z.boolean().describe("false for a prerequisite the notes assume but never explain"),
      }),
    )
    .min(3)
    .max(45),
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
export type MapOut = z.infer<typeof MapSchema>;

const Option = z.object({
  text: z.string().max(200),
  correct: z.boolean(),
  misconceptionTag: z.string().max(40).describe("short kebab-case tag naming the misconception this wrong option reveals; empty for the correct option"),
  misconception: z.string().max(200).describe("one sentence describing the mistaken belief behind this option; empty for the correct option"),
});
const MCQ = z.object({
  prompt: z.string().max(400),
  options: z.array(Option).min(3).max(4),
  explanation: z.string().max(400).describe("why the correct answer is right, in plain words"),
});
export type MCQOut = z.infer<typeof MCQ>;

/** Two diagnostic questions on one concept: the main one and a follow-up from a different angle. */
export const DiagnosticSchema = z.object({ main: MCQ, followUp: MCQ });

export const LessonSchema = z.object({
  keyIdea: z.string().max(200).describe("the one sentence to remember"),
  explanation: z.string().max(1400).describe("2-4 short paragraphs separated by blank lines, plain words, builds from what the student already knows"),
  workedExample: z.string().max(900).describe("a step-by-step worked example, one step per line"),
  cites: z.array(z.number().int()).max(6).describe("pages of the student's notes this lesson draws on"),
  check: z.array(MCQ).length(3).describe("three quick check questions, easy to medium"),
});
export type LessonOut = z.infer<typeof LessonSchema>;

export const TeachReplySchema = z.object({
  reply: z.string().max(500).describe("the classmate's next message: one short question or reaction"),
});

export const TeachReportSchema = z.object({
  good: z.array(z.string().max(200)).max(5).describe("things the student explained correctly"),
  skipped: z.array(z.string().max(200)).max(5).describe("important parts they left out"),
  wrong: z
    .array(
      z.object({
        claim: z.string().max(240).describe("what the student said that is wrong"),
        fix: z.string().max(300).describe("the correct idea, kindly"),
        misconceptionTag: z.string().max(40),
        page: z.number().int().describe("page of the notes that explains it, or 0"),
      }),
    )
    .max(5),
  verdict: z.enum(["correct", "partial", "wrong"]).describe("correct = sound and complete enough to teach a classmate; partial = right idea with gaps; wrong = a core misconception"),
  summary: z.string().max(300).describe("one or two encouraging, honest sentences"),
});
export type TeachReport = z.infer<typeof TeachReportSchema>;

export const FlawSchema = z.object({
  problem: z.string().max(500),
  steps: z
    .array(
      z.object({
        text: z.string().max(300),
        flawed: z.boolean(),
        misconceptionTag: z.string().max(40).describe("empty for a correct step"),
        misconception: z.string().max(200).describe("the mistaken belief behind a flawed step; empty for a correct step"),
        fix: z.string().max(300).describe("the corrected step; empty for a correct step"),
      }),
    )
    .min(4)
    .max(8),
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
});
export type XrayOut = z.infer<typeof XraySchema>;

const PilotItem = z.object({
  prompt: z.string().max(400),
  options: z.array(z.string().max(160)).length(4),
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
    .length(6),
});
