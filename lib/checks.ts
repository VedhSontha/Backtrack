import type { Confidence } from "@/lib/rootcause/engine";

export type CheckSummary = { total: number; right: number; sure: number; passed: boolean };

/**
 * How a set of quick checks went. `sure` counts only right answers given as "Sure", so the summary never
 * calls a "Not sure" answer confident. Passing needs two right answers that weren't guesses.
 */
export function summarizeChecks(results: { correct: boolean; confidence: Confidence }[]): CheckSummary {
  const right = results.filter((r) => r.correct);
  return {
    total: results.length,
    right: right.length,
    sure: right.filter((r) => r.confidence === "sure").length,
    passed: right.filter((r) => r.confidence !== "guess").length >= 2,
  };
}
