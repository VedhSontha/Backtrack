import { depths } from "./dag";
import type { Graph, Mastery } from "./types";

function walk(graph: Graph, start: string, up: boolean): Set<string> {
  const seen = new Set<string>();
  const stack = [start];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const l of graph.links) {
      const next = up ? (l.target === cur ? l.source : null) : l.source === cur ? l.target : null;
      if (next && !seen.has(next)) {
        seen.add(next);
        stack.push(next);
      }
    }
  }
  return seen;
}

/** Follow incoming edges only. Hovering a foundation must never light up all its dependents. */
export function prerequisiteChain(graph: Graph, id: string): string[] {
  return [id, ...walk(graph, id, true)];
}

/** A concept plus everything it builds on and everything built on it. */
export function chainOf(graph: Graph, id: string): string[] {
  return [id, ...walk(graph, id, true), ...walk(graph, id, false)].filter((x, i, a) => a.indexOf(x) === i);
}

/** The most foundational gap at or underneath a concept, or null when that whole chain is fine. */
export function rootCauseOf(graph: Graph, mastery: Record<string, Mastery>, id: string): string | null {
  const depth = depths(graph);
  const gaps = [id, ...walk(graph, id, true)].filter((x) => mastery[x] === "gap");
  if (!gaps.length) return null;
  return gaps.sort((a, b) => (depth[a] ?? 0) - (depth[b] ?? 0) || a.localeCompare(b))[0];
}
