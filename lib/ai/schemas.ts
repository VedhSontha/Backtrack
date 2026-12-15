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
