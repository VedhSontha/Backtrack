import { describe, expect, it } from "vitest";
import { depths, prerequisitesOf, sanitizeGraph } from "./dag";
import { calc, node } from "./fixtures";

const n = node;

describe("sanitizeGraph", () => {
  it("breaks a loop by removing its weakest link", () => {
    const g = sanitizeGraph({
      nodes: [n("a"), n("b"), n("c")],
      links: [
        { source: "a", target: "b", strength: 0.9 },
        { source: "b", target: "c", strength: 0.8 },
        { source: "c", target: "a", strength: 0.2 },
      ],
    });
    expect(g.links.map((l) => `${l.source}>${l.target}`)).toEqual(["a>b", "b>c"]);
  });
  it("drops links to unknown concepts and self-links", () => {
    const g = sanitizeGraph({ nodes: [n("a"), n("b")], links: [{ source: "a", target: "zzz", strength: 1 }, { source: "a", target: "a", strength: 1 }, { source: "a", target: "b", strength: 1 }] });
    expect(g.links).toHaveLength(1);
  });
  it("keeps a duplicated id once", () => {
    expect(sanitizeGraph({ nodes: [n("x"), n("x"), n("y")], links: [] }).nodes.map((x) => x.id)).toEqual(["x", "y"]);
  });
  it("keeps at most 40 concepts, preferring the most connected", () => {
    const nodes = Array.from({ length: 50 }, (_, i) => n(`c${i}`));
    const links = Array.from({ length: 40 }, (_, i) => ({ source: `c${i}`, target: `c${i + 1}`, strength: 0.5 }));
    const g = sanitizeGraph({ nodes, links });
    expect(g.nodes).toHaveLength(40);
    expect(g.nodes.some((x) => x.id === "c49")).toBe(false);
    g.links.forEach((l) => expect(g.nodes.some((x) => x.id === l.source) && g.nodes.some((x) => x.id === l.target)).toBe(true));
  });
  it("drops duplicate links, keeping the strongest", () => {
    const g = sanitizeGraph({ nodes: [n("a"), n("b")], links: [{ source: "a", target: "b", strength: 0.3 }, { source: "a", target: "b", strength: 0.8 }] });
    expect(g.links).toEqual([{ source: "a", target: "b", strength: 0.8 }]);
  });
});

describe("depths", () => {
  it("measures the longest chain of prerequisites", () => {
    expect(depths(calc)).toEqual({ fractions: 0, algebra: 0, slope: 1, derivative: 2, chainRule: 3 });
  });
});

describe("prerequisitesOf", () => {
  it("lists direct prerequisites, strongest first", () => {
    expect(prerequisitesOf(calc, "derivative")).toEqual(["slope", "algebra"]);
    expect(prerequisitesOf(calc, "fractions")).toEqual([]);
  });
});
