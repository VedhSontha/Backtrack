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
    if (grade === "correct") s.results[nodeId] = "shaky";
    else {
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
  }
  return finish(s, graph);
}

function finish(s: RCState, graph: Graph): RCState {
  s.done = nextStep(s) === null;
  s.root = s.done ? findRoot(s, graph) : null;
  return s;
}

/**
 * The root cause: the most foundational gap whose own prerequisites are all understood (or known).
 * If no gap is fully explained (the question cap was hit), the most foundational gap found.
 * With no gaps at all, the most foundational shaky concept.
 */
export function findRoot(s: RCState, graph: Graph): string | null {
  const d = depths(graph);
  const ok = (id: string) => s.results[id] === "understood" || s.skip.includes(id);
  const byDepth = (ids: string[]) => [...ids].sort((a, b) => (d[a] ?? 0) - (d[b] ?? 0) || s.order.indexOf(a) - s.order.indexOf(b));

  const gaps = s.order.filter((id) => s.results[id] === "gap");
  const explained = gaps.filter((id) => prerequisitesOf(graph, id).every(ok));
  if (explained.length) return byDepth(explained)[0];
  if (gaps.length) return byDepth(gaps)[0];
  const shaky = s.order.filter((id) => s.results[id] === "shaky");
  return shaky.length ? byDepth(shaky)[0] : null;
}
