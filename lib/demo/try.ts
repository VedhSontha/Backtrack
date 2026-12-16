import type { LessonOut } from "@/lib/ai/schemas";
import { tidyMCQ, type MCQ } from "@/lib/rootcause/mcq";
import { demoLessons } from "./lessons";
import { demoQuestions } from "./questions";
import { demoRetest } from "./retest";

// What the public demo (/try) shows on each concept: no AI calls, nothing saved.

export type SampleDiagnostic = { main: MCQ; followUp: MCQ; repeatTags: string[] };

/** The diagnosis questions on a concept, options shuffled the way the live app shuffles AI questions. */
export function sampleDiagnostic(nodeId: string): SampleDiagnostic {
  const d = demoQuestions[nodeId];
  return { main: tidyMCQ(d.main, `try:${nodeId}:m`)!, followUp: tidyMCQ(d.followUp, `try:${nodeId}:f`)!, repeatTags: [] };
}

/** The questions for "Try again": a separate pair per concept, never one asked in the diagnosis or the lesson. */
export function retestDiagnostic(nodeId: string): SampleDiagnostic {
  const d = demoRetest[nodeId];
  return { main: tidyMCQ(d.main, `retest:${nodeId}:m`)!, followUp: tidyMCQ(d.followUp, `retest:${nodeId}:f`)!, repeatTags: [] };
}

/** The short lesson on a concept, its check options shuffled like an AI-written lesson's are. */
export function sampleLesson(nodeId: string): LessonOut {
  const l = demoLessons[nodeId];
  return { ...l, check: l.check.map((c, i) => tidyMCQ(c, `lesson:${nodeId}:${i}`) ?? c) };
}
