import { depths } from "./dag";
import type { Graph, Mastery } from "./types";

/** Every concept that builds on `id`, directly or indirectly (breadth-first order). */
export function dependentsOf(graph: Graph, id: string): string[] {
  const out: string[] = [];
  const seen = new Set([id]);
  const queue = [id];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const l of graph.links) {
      if (l.source === cur && !seen.has(l.target)) {
        seen.add(l.target);
        out.push(l.target);
        queue.push(l.target);
      }
    }
  }
  return out;
}

/**
 * Concepts that fixing `rootId` really opens up, lowest level first: dependents not yet understood whose every
 * prerequisite is then in place: understood or shaky (green/amber), the root itself, or another concept this
 * fix opens. A dependent still blocked by a gap or an untested prerequisite elsewhere is not counted.
 */
export function unlocks(graph: Graph, rootId: string, mastery: Record<string, Mastery>): string[] {
  const d = depths(graph);
  const candidates = dependentsOf(graph, rootId)
    .filter((id) => mastery[id] !== "green")
    .sort((a, b) => (d[a] ?? 0) - (d[b] ?? 0));
  const opened = new Set<string>();
  const ready = (p: string) => p === rootId || opened.has(p) || mastery[p] === "green" || mastery[p] === "amber";
  // Lowest level first, so a concept's prerequisites are decided before it is.
  for (const id of candidates) {
    if (graph.links.filter((l) => l.target === id).every((l) => ready(l.source))) opened.add(id);
  }
  return candidates.filter((id) => opened.has(id));
}

/** Shortest chain of "builds on" links from the root cause up to the target, inclusive. */
export function recoveryPath(graph: Graph, rootId: string, targetId: string): string[] {
  if (rootId === targetId) return [rootId];
  const prev = new Map<string, string>();
  const queue = [rootId];
  const seen = new Set([rootId]);
  while (queue.length) {
    const cur = queue.shift()!;
    for (const l of graph.links) {
      if (l.source !== cur || seen.has(l.target)) continue;
      seen.add(l.target);
      prev.set(l.target, cur);
      if (l.target === targetId) {
        const path = [targetId];
        while (path[0] !== rootId) path.unshift(prev.get(path[0])!);
        return path;
      }
      queue.push(l.target);
    }
  }
  return [];
}

const MINUTES: Record<Mastery, number> = { gap: 12, untested: 12, amber: 6, green: 0 };

/** Rough study time for a path: 12 min per gap/untested concept, 6 per shaky one. */
export function estimateMinutes(path: string[], mastery: Record<string, Mastery>): number {
  return path.reduce((sum, id) => sum + MINUTES[mastery[id] ?? "untested"], 0);
}

/**
 * The map in the "After" preview: as it would look once `root` is fixed. Only the root changes. What it unlocks
 * keeps its own state (a gap above it is still unlearned, not "Not tested"): the preview lights those up instead.
 */
export function afterFixing(mastery: Record<string, Mastery>, root: string): Record<string, Mastery> {
  return { ...mastery, [root]: "green" };
}
