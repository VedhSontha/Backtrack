import { depths } from "@/lib/graph/dag";
import { unlocks } from "@/lib/graph/unlock";
import type { Graph, Mastery } from "@/lib/graph/types";

export type NextMove =
  | { kind: "upload" }
  | { kind: "done" }
  | { kind: "lesson"; nodeId: string; unlocks: number }
  | { kind: "teachback"; nodeId: string }
  | { kind: "diagnose"; nodeId: string };

/**
 * The one thing to do next on a map: fix the most foundational gap, then firm up the most foundational
 * shaky concept, then diagnose from the top of what hasn't been tested.
 */
export function nextMove(graph: Graph | null, mastery: Record<string, Mastery>): NextMove {
  if (!graph || graph.nodes.length === 0) return { kind: "upload" };
  const depth = depths(graph);
  const state = (id: string) => mastery[id] ?? "untested";
  const byDepth = (ids: string[], dir: 1 | -1) => [...ids].sort((a, b) => dir * ((depth[a] ?? 0) - (depth[b] ?? 0)) || a.localeCompare(b));
  const ids = graph.nodes.map((n) => n.id);

  const gaps = ids.filter((id) => state(id) === "gap");
  if (gaps.length) {
    const lowest = Math.min(...gaps.map((id) => depth[id] ?? 0));
    const pick = gaps
      .filter((id) => (depth[id] ?? 0) === lowest)
      .map((id) => ({ id, opens: unlocks(graph, id, mastery).length }))
      .sort((a, b) => b.opens - a.opens || a.id.localeCompare(b.id))[0];
    return { kind: "lesson", nodeId: pick.id, unlocks: pick.opens };
  }
  const shaky = byDepth(ids.filter((id) => state(id) === "amber"), 1);
  if (shaky.length) return { kind: "teachback", nodeId: shaky[0] };
  const untested = byDepth(ids.filter((id) => state(id) === "untested"), -1);
  if (untested.length) return { kind: "diagnose", nodeId: untested[0] };
  return { kind: "done" };
}

export function masteryCounts(graph: Graph, mastery: Record<string, Mastery>) {
  const c = { green: 0, amber: 0, gap: 0, untested: 0, total: graph.nodes.length };
  for (const n of graph.nodes) c[mastery[n.id] ?? "untested"]++;
  return c;
}

/** Compare the current map for each subject, newest first for ties. */
export function studyFocus<T extends { graph: Graph; mastery: Record<string, Mastery> }>(maps: T[]) {
  const rank = { lesson: 4, teachback: 3, diagnose: 2, done: 1, upload: 0 };
  let map: T | null = null;
  let move: NextMove = { kind: "upload" };
  for (const candidate of maps) {
    const next = nextMove(candidate.graph, candidate.mastery);
    if (rank[next.kind] > rank[move.kind] ||
      (next.kind === "lesson" && move.kind === "lesson" && next.unlocks > move.unlocks)) {
      map = candidate;
      move = next;
    }
  }
  return { map, move };
}
