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
  /** Concepts answered right but with a guess somewhere: uncertainty, not a confirmed weakness. */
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

export function startRun(graph: Graph, targetId: string, opts: { knownGreen?: Set<string>; maxNodes?: number } = {}): RCState {
  const s: RCState = {
    target: targetId,
    stack: [targetId],
    results: {},
    pendingFollowUp: null,
    confidentMisconceptions: [],
    slips: [],
    unsure: [],
    order: [],
    skip: [...(opts.knownGreen ?? [])].filter((id) => id !== targetId),
    maxNodes: opts.maxNodes ?? 8,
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
    if (grade === "correct") {
      s.results[nodeId] = "shaky";
      // Wrong first, right on the follow-up: a slip that may come from underneath, so keep digging.
      // Right first (a guess), right again: plain uncertainty about this concept, nothing below to chase.
      if (prev.firstWasWrong?.includes(nodeId)) {
        s.slips.push(nodeId);
        descend();
      } else s.unsure.push(nodeId);
    } else {
      s.results[nodeId] = "gap";
      descend();
    }
  } else if (grade === "correct") {
    s.results[nodeId] = "understood";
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
