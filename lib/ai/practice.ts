import type { Graph } from "@/lib/graph/types";

// Recover a study activity without inferring a grade, gap or due date.
export function practiceFor(graph: Graph, id: string) {
  const node = graph.nodes.find(n => n.id === id);
  if (!node) return null;
  const before = new Set(graph.links.filter(l => l.target === id).map(l => l.source));
  const basics = graph.nodes.filter(n => before.has(n.id)).slice(0, 3);
  const other = graph.nodes.find(n => n.id !== id && n.summary !== node.summary && n.name !== node.name);
  return {
    name: node.name, summary: node.summary, pages: node.pages,
    basics: basics.map(n => ({ name: n.name, summary: n.summary })),
    contrast: other ? { name: other.name, summary: other.summary } : null,
  };
}
export type Practice = NonNullable<ReturnType<typeof practiceFor>>;
