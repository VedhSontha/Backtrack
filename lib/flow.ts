import type { Verdict } from "./mastery";

/** What just happened in a learning feature. */
export type FlowEvent =
  | { kind: "xray"; nodeId: string }
  | { kind: "rootcause"; root: string }
  | { kind: "lesson"; nodeId: string }
  | { kind: "teachback"; nodeId: string; verdict: Verdict }
  | { kind: "flaw"; nodeId: string; passed: boolean; target?: string | null };

export type FlowFeature = "rootcause" | "lesson" | "teachback" | "flaw" | "retest" | "review-scheduled";
export type FlowStep = { feature: FlowFeature; nodeId: string };

/**
 * The one learning loop: X-ray finds the mistake → Root Cause digs to the gap → lesson → Teach-Back proves it →
 * Find the Flaw challenges it → the concept the student was originally stuck on is retested (or, if the gap was
 * that concept itself, a review is scheduled). Any failed check goes back to the lesson.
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
      if (!e.passed) return { feature: "lesson", nodeId: e.nodeId };
      return e.target && e.target !== e.nodeId ? { feature: "retest", nodeId: e.target } : { feature: "review-scheduled", nodeId: e.nodeId };
  }
}

export function stepHref(mapId: string, step: FlowStep, target?: string | null): string {
  if (step.feature === "review-scheduled") return `/app/map/${mapId}?root=${encodeURIComponent(step.nodeId)}`;
  if (step.feature === "retest") return `/app/map/${mapId}/rootcause?node=${encodeURIComponent(step.nodeId)}`;
  const t = target && target !== step.nodeId ? `&target=${encodeURIComponent(target)}` : "";
  return `/app/map/${mapId}/${step.feature}?node=${encodeURIComponent(step.nodeId)}${t}`;
}

export const STEP_LABEL: Record<FlowFeature, string> = {
  rootcause: "Find out why",
  lesson: "Learn it",
  teachback: "Teach it back",
  flaw: "Take the challenge",
  retest: "Now retry what you were stuck on",
  "review-scheduled": "See your map",
};
