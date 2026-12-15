import type { Verdict } from "./mastery";

/** What just happened in a learning feature. */
export type FlowEvent =
  | { kind: "xray"; nodeId: string }
  | { kind: "rootcause"; root: string }
  | { kind: "lesson"; nodeId: string }
  | { kind: "teachback"; nodeId: string; verdict: Verdict }
  | { kind: "flaw"; nodeId: string; passed: boolean };

export type FlowFeature = "rootcause" | "lesson" | "teachback" | "flaw" | "review-scheduled";
export type FlowStep = { feature: FlowFeature; nodeId: string };

/**
 * The one learning loop: X-ray finds the mistake → Root Cause digs to the gap → lesson → Teach-Back proves it →
 * Find the Flaw challenges it → a review is scheduled. Any failed check goes back to the lesson.
 */
export function nextStepAfter(e: FlowEvent): FlowStep {
  switch (e.kind) {
    case "xray":
      return { feature: "rootcause", nodeId: e.nodeId };
    case "rootcause":
      return { feature: "lesson", nodeId: e.root };
    case "lesson":
      return { feature: "teachback", nodeId: e.nodeId };
    case "teachback":
      return { feature: e.verdict === "correct" ? "flaw" : "lesson", nodeId: e.nodeId };
    case "flaw":
      return { feature: e.passed ? "review-scheduled" : "lesson", nodeId: e.nodeId };
  }
}

export function stepHref(mapId: string, step: FlowStep, target?: string | null): string {
  if (step.feature === "review-scheduled") return `/app/map/${mapId}?root=${encodeURIComponent(step.nodeId)}`;
  const t = target && target !== step.nodeId ? `&target=${encodeURIComponent(target)}` : "";
  return `/app/map/${mapId}/${step.feature}?node=${encodeURIComponent(step.nodeId)}${t}`;
}

export const STEP_LABEL: Record<FlowFeature, string> = {
  rootcause: "Find out why",
  lesson: "Learn it",
  teachback: "Teach it back",
  flaw: "Take the challenge",
  "review-scheduled": "See your map",
};
