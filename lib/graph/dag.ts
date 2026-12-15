import type { Graph, MapLink, MapNode } from "./types";

const MAX_NODES = 40;
const key = (l: { source: string; target: string }) => `${l.source}\u0000${l.target}`;

/** Cleans an AI-made concept graph: unique ids, valid links, at most 40 nodes, no loops. */
export function sanitizeGraph(raw: { nodes: MapNode[]; links: MapLink[] }): Graph {
  const seen = new Set<string>();
  let nodes = raw.nodes.filter((n) => n && typeof n.id === "string" && n.id && !seen.has(n.id) && seen.add(n.id));

  const cleanLinks = (ids: Set<string>, links: MapLink[]) => {
    const best = new Map<string, MapLink>();
    for (const l of links) {
      if (!ids.has(l.source) || !ids.has(l.target) || l.source === l.target) continue;
      const strength = Math.max(0, Math.min(1, Number.isFinite(l.strength) ? l.strength : 0.5));
      const prev = best.get(key(l));
      if (!prev || strength > prev.strength) best.set(key(l), { source: l.source, target: l.target, strength });
    }
    // keep original order of first appearance
    const order: MapLink[] = [];
    const added = new Set<string>();
    for (const l of links) {
      const k = key(l);
      if (best.has(k) && !added.has(k)) {
        order.push(best.get(k)!);
        added.add(k);
      }
    }
    return order;
  };

  let links = cleanLinks(new Set(nodes.map((n) => n.id)), raw.links ?? []);

  if (nodes.length > MAX_NODES) {
    const degree = new Map<string, number>();
    for (const l of links) {
      degree.set(l.source, (degree.get(l.source) ?? 0) + 1);
      degree.set(l.target, (degree.get(l.target) ?? 0) + 1);
    }
    const keep = new Set(
      nodes
        .map((n, i) => ({ id: n.id, i, d: degree.get(n.id) ?? 0 }))
        .sort((a, b) => b.d - a.d || a.i - b.i)
        .slice(0, MAX_NODES)
        .map((x) => x.id),
    );
    nodes = nodes.filter((n) => keep.has(n.id));
    links = cleanLinks(keep, links);
  }

  // Break loops: find a cycle, drop its weakest link, repeat.
  for (let cycle = findCycle(nodes, links); cycle; cycle = findCycle(nodes, links)) {
    const weakest = cycle.reduce((a, b) => (b.strength < a.strength ? b : a));
    links = links.filter((l) => l !== weakest);
  }
  return { nodes, links };
}

function findCycle(nodes: MapNode[], links: MapLink[]): MapLink[] | null {
  const out = new Map<string, MapLink[]>();
  for (const l of links) out.set(l.source, [...(out.get(l.source) ?? []), l]);
  const state = new Map<string, 1 | 2>(); // 1 = on stack, 2 = done
  const stack: MapLink[] = [];

  const visit = (id: string): MapLink[] | null => {
    state.set(id, 1);
    for (const l of out.get(id) ?? []) {
      const s = state.get(l.target);
      if (s === 1) {
        const start = stack.findIndex((x) => x.source === l.target);
        return [...stack.slice(start === -1 ? stack.length : start), l];
      }
      if (!s) {
        stack.push(l);
        const found = visit(l.target);
        if (found) return found;
        stack.pop();
      }
    }
    state.set(id, 2);
    return null;
  };

  for (const n of nodes) {
    if (!state.get(n.id)) {
      const found = visit(n.id);
      if (found) return found;
    }
  }
  return null;
}

/** Longest chain of prerequisites below each concept (0 = none). Assumes no loops. */
export function depths(graph: Graph): Record<string, number> {
  const d: Record<string, number> = {};
  const memo = (id: string, guard = new Set<string>()): number => {
    if (d[id] !== undefined) return d[id];
    if (guard.has(id)) return 0;
    guard.add(id);
    const pre = graph.links.filter((l) => l.target === id).map((l) => memo(l.source, guard) + 1);
    d[id] = pre.length ? Math.max(...pre) : 0;
    return d[id];
  };
  graph.nodes.forEach((n) => memo(n.id));
  return d;
}

/** Direct prerequisites of a concept, strongest link first. */
export function prerequisitesOf(graph: Graph, id: string): string[] {
  return graph.links
    .filter((l) => l.target === id)
    .sort((a, b) => b.strength - a.strength)
    .map((l) => l.source);
}

/** Concepts that directly depend on this one. */
export function dependentsDirect(graph: Graph, id: string): string[] {
  return graph.links.filter((l) => l.source === id).map((l) => l.target);
}
