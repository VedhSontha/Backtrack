import type { MCQ } from "@/lib/rootcause/mcq";

// Shorthand for the hand-written sample questions: [text, correct, misconception tag, misconception].
export type O = [text: string, correct: boolean, tag?: string, misconception?: string];

export const q = (prompt: string, explanation: string, ...opts: O[]): MCQ => ({
  prompt,
  explanation,
  options: opts.map(([text, correct, tag = "", misconception = ""]) => ({ text, correct, misconceptionTag: tag, misconception })),
});
