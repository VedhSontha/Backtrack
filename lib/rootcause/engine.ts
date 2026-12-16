import { depths, prerequisitesOf } from "@/lib/graph/dag";
import type { Graph } from "@/lib/graph/types";

export type Confidence = "sure" | "unsure" | "guess";
export type Grade = "correct" | "partial" | "wrong";
export type NodeResult = "understood" | "shaky" | "gap";
export type Answer = { grade: Grade; confidence: Confidence; repeatMisconception: boolean };

/** Serializable state of one diagnosis. */
export interface RCState {
  target: string;
  stack: string[];
  results: Record<string, NodeResult>;
  pendingFollowUp: string | null;
  confidentMisconceptions: string[];
  /** Concepts answered wrong once and right on the follow-up: a slip, worth checking underneath. */
  slips: string[];
  /** Concepts whose first answer was wrong (internal: tells a slip from a guess on the follow-up). */
  firstWasWrong?: string[];
  /** Concepts that need two right, sure answers to count as understood (say, after a lesson whose checks failed). */
  confirm?: string[];
  /** Concepts to confirm whose first answer was right and sure (internal). */
  firstWasRight?: string[];
  /** Concepts answered right but never with certainty ("Not sure", or a guess): uncertainty, not a confirmed weakness. */
  unsure: string[];
  /** Concepts asked about, in order. */
  order: string[];
  skip: string[];
  maxNodes: number;
  tested: number;
  questions: number;
  done: boolean;
  root: string | null;
}

/**
 * `checkFirst`: concepts to check before the target, never skipped. A retest uses it for the concept a lesson
 * just covered when its checks went badly, so a right answer on the target can't hide that it's still missing.
 * `confirm`: concepts where one right answer isn't enough: they need a second, and both right and sure.
 */
export function startRun(graph: Graph, targetId: string, opts: { knownGreen?: Set<string>; maxNodes?: number; checkFirst?: string[]; confirm?: string[] } = {}): RCState {
  const first = (opts.checkFirst ?? []).filter((id) => id !== targetId);
  const s: RCState = {
    target: targetId,
    // The stack is asked from the end: the concepts to check first, in the order given, then the target.
    stack: [targetId, ...[...first].reverse()],
    results: {},
    pendingFollowUp: null,
    confidentMisconceptions: [],
    slips: [],
    unsure: [],
    order: [],
    skip: [...(opts.knownGreen ?? [])].filter((id) => id !== targetId && !first.includes(id)),
    maxNodes: opts.maxNodes ?? 8,
    ...(opts.confirm?.length ? { confirm: [...opts.confirm] } : {}),
    tested: 0,
    questions: 0,
    done: false,
    root: null,
  };
  return finish(s, graph);
}

/** What to ask next: a follow-up on the same concept, the next concept down, or null when finished. */
export function nextStep(s: RCState): { nodeId: string; followUp: boolean } | null {
  if (s.pendingFollowUp) return { nodeId: s.pendingFollowUp, followUp: true };
  if (s.tested >= s.maxNodes) return null;
  for (let i = s.stack.length - 1; i >= 0; i--) {
    const id = s.stack[i];
    if (!s.results[id] && !s.skip.includes(id) && !s.order.includes(id)) return { nodeId: id, followUp: false };
  }
  return null;
}

export function recordAnswer(prev: RCState, graph: Graph, nodeId: string, a: Answer): RCState {
  const s: RCState = {
    ...prev,
    stack: [...prev.stack],
    results: { ...prev.results },
    order: [...prev.order],
    confidentMisconceptions: [...prev.confidentMisconceptions],
    slips: [...(prev.slips ?? [])],
    unsure: [...(prev.unsure ?? [])],
    questions: prev.questions + 1,
  };
  // A correct answer the student was only guessing counts as partly right.
  const grade: Grade = a.grade === "correct" && a.confidence === "guess" ? "partial" : a.grade;
  if (a.grade === "wrong" && a.confidence === "sure" && !s.confidentMisconceptions.includes(nodeId)) s.confidentMisconceptions.push(nodeId);

  const isFollowUp = prev.pendingFollowUp === nodeId;
  if (!isFollowUp) {
    s.tested += 1;
    s.order.push(nodeId);
    // Remove the node from the stack: it is being handled now.
    const at = s.stack.lastIndexOf(nodeId);
    if (at !== -1) s.stack.splice(at, 1);
  }
  s.pendingFollowUp = null;

  const descend = () => {
    const pre = prerequisitesOf(graph, nodeId).filter((id) => !s.results[id] && !s.order.includes(id));
    // Push weakest first so the strongest prerequisite is asked next.
    for (const id of [...pre].reverse()) s.stack.push(id);
  };

  if (isFollowUp) {
    const firstWasWrong = prev.firstWasWrong?.includes(nodeId) ?? false;
    if (prev.firstWasRight?.includes(nodeId)) {
      // Confirming a right, sure first answer. Right and sure again: understood. Right but unsure (or a guess):
      // uncertainty. Wrong this time: a likely weak spot, so check what's underneath.
      if (grade === "correct" && a.confidence === "sure") s.results[nodeId] = "understood";
      else if (a.grade === "correct") {
        s.results[nodeId] = "shaky";
        s.unsure.push(nodeId);
      } else {
        s.results[nodeId] = "shaky";
        s.slips.push(nodeId);
        descend();
      }
    } else if (a.grade === "correct" && !firstWasWrong) {
      // Right first (a guess), right again, even if guessed again: uncertainty about this concept, nothing below to chase.
      s.results[nodeId] = "shaky";
      s.unsure.push(nodeId);
    } else if (grade === "correct") {
      // Wrong first, right on the follow-up: a slip that may come from underneath, so keep digging.
      s.results[nodeId] = "shaky";
      s.slips.push(nodeId);
      descend();
    } else {
      // Wrong again, or wrong and then only a lucky guess: a gap.
      s.results[nodeId] = "gap";
      descend();
    }
  } else if (grade === "correct") {
    // Right and sure: understood (unless it needs confirming). Right but "Not sure": shaky, never a confident pass.
    if (a.confidence === "sure" && prev.confirm?.includes(nodeId)) {
      s.pendingFollowUp = nodeId;
      s.firstWasRight = [...(prev.firstWasRight ?? []), nodeId];
    } else if (a.confidence === "sure") s.results[nodeId] = "understood";
    else {
      s.results[nodeId] = "shaky";
      s.unsure.push(nodeId);
    }
  } else if (grade === "wrong" && a.repeatMisconception) {
    s.results[nodeId] = "gap";
    descend();
  } else {
    s.pendingFollowUp = nodeId;
    if (a.grade !== "correct") s.firstWasWrong = [...(prev.firstWasWrong ?? []), nodeId];
  }
  return finish(s, graph);
}

function finish(s: RCState, graph: Graph): RCState {
  s.done = nextStep(s) === null;
  s.root = s.done ? findRoot(s, graph) : null;
  return s;
}

/**
 * The root cause: the most foundational confirmed gap whose own prerequisites are all understood (or known).
 * If no gap is fully explained (the question cap was hit), the most foundational gap found.
 * Without a confirmed gap there is no root cause: see `outcome` for slips and uncertainty.
 */
export function findRoot(s: RCState, graph: Graph): string | null {
  const d = depths(graph);
  const ok = (id: string) => s.results[id] === "understood" || s.skip.includes(id);
  const gaps = s.order.filter((id) => s.results[id] === "gap");
  const explained = gaps.filter((id) => prerequisitesOf(graph, id).every(ok));
  const pool = explained.length ? explained : gaps;
  return pool.length ? byDepth(pool, d, s.order)[0] : null;
}

function byDepth(ids: string[], d: Record<string, number>, order: string[]) {
  return [...ids].sort((a, b) => (d[a] ?? 0) - (d[b] ?? 0) || order.indexOf(a) - order.indexOf(b));
}

export type Outcome =
  | { kind: "gap"; nodeId: string }
  | { kind: "slip"; nodeId: string }
  | { kind: "unsure"; nodeIds: string[] }
  | { kind: "clear" };

/** What a finished diagnosis can honestly claim, from strongest evidence to weakest. */
export function outcome(s: RCState, graph: Graph): Outcome {
  const root = findRoot(s, graph);
  if (root) return { kind: "gap", nodeId: root };
  const d = depths(graph);
  const slips = (s.slips ?? []).filter((id) => s.results[id] === "shaky");
  if (slips.length) return { kind: "slip", nodeId: byDepth(slips, d, s.order)[0] };
  const unsure = (s.unsure ?? []).filter((id) => s.results[id] === "shaky");
  if (unsure.length) return { kind: "unsure", nodeIds: byDepth(unsure, d, s.order) };
  return { kind: "clear" };
}
