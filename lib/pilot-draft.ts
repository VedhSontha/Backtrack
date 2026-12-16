import type { MapNode } from "./graph/types";
import { shuffleQuiz, type PilotMCQ } from "./pilot";

// A reviewable recognition exercise, not a substitute for an AI-written application test.
export function mapDraft(nodes: MapNode[], seed: string) {
  const used = new Set<string>();
  const choices: { id: string; name: string; clue: string }[] = [];
  for (const node of nodes) {
    const name = node.name.trim();
    if (!name || !node.fromNotes) continue;
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const clue = node.summary.trim().replace(new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "giu"), "____");
    const keys = [name, clue].map(s => s.toLowerCase().replace(/\s+/g, " "));
    if (clue.length > 160 || !clue.replace(/____/g, "").trim() || keys.some(k => used.has(k))) continue;
    keys.forEach(k => used.add(k));
    choices.push({ id: node.id, name, clue });
  }
  if (choices.length < 6) return null;
  const make = (side: "a" | "b"): PilotMCQ[] => shuffleQuiz(choices.slice(0, 6).map((item, i) => ({
    id: side + (i + 1), nodeId: item.id, answer: 0,
    prompt: side === "a" ? `Which concept fits this description? ${item.clue}` : `Which description fits “${item.name}”?`,
    options: [0, 1, 2, 3].map(offset => {
      const option = choices[(i + (side === "a" ? offset : -offset) + choices.length) % choices.length];
      return side === "a" ? option.name : option.clue;
    }),
  })), seed + ":" + side);
  return { a: make("a"), b: make("b") };
}
