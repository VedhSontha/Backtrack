import { expect, it } from "vitest";
import { mapDraft } from "./pilot-draft";

const nodes = Array.from({ length: 6 }, (_, i) => ({
  id: String(i), name: "Term+" + i, summary: "Term+" + i + " means idea " + i,
  fromNotes: true, pages: [1],
}));

it("pairs six concepts with distinct choices and keeps both keys correct after shuffling", () => {
  const result = mapDraft(nodes, "test")!;
  expect(result.a).toHaveLength(6);
  expect(result.b).toHaveLength(6);
  for (const [i, a] of result.a.entries()) {
    const b = result.b[i];
    expect(a.nodeId).toBe(b.nodeId);
    expect(a.options[a.answer]).toBe(nodes[i].name);
    expect(a.prompt).not.toContain(nodes[i].name);
    expect(b.options[b.answer]).toBe("____ means idea " + i);
    for (const q of [a,b]) expect(new Set(q.options).size).toBe(4);
  }
});

it("falls back to manual entry rather than repeating or truncating choices", () => {
  expect(mapDraft(nodes.slice(1).concat(nodes[1]), "test")).toBeNull();
  expect(mapDraft(nodes.slice(1).concat({ ...nodes[0], summary: "x".repeat(161) }), "test")).toBeNull();
});
