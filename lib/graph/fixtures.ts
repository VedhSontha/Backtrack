import type { Graph, MapNode } from "./types";

export const node = (id: string): MapNode => ({ id, name: id, summary: "", pages: [], fromNotes: true });

/** fractions → slope → derivative → chainRule, plus algebra → derivative. */
export const calc: Graph = {
  nodes: ["fractions", "algebra", "slope", "derivative", "chainRule"].map(node),
  links: [
    { source: "fractions", target: "slope", strength: 0.9 },
    { source: "slope", target: "derivative", strength: 0.9 },
    { source: "algebra", target: "derivative", strength: 0.7 },
    { source: "derivative", target: "chainRule", strength: 0.9 },
  ],
};

/** A straight chain c0 → c1 → … → c(n-1). */
export function chain(n: number): Graph {
  return {
    nodes: Array.from({ length: n }, (_, i) => node(`c${i}`)),
    links: Array.from({ length: n - 1 }, (_, i) => ({ source: `c${i}`, target: `c${i + 1}`, strength: 0.8 })),
  };
}
