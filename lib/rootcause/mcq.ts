import type { MCQOut } from "@/lib/ai/schemas";

export type MCQ = MCQOut;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Validates an AI question (exactly one correct option, no duplicates) and shuffles its options deterministically. */
export function tidyMCQ(q: MCQ, seed: string): MCQ | null {
  const seen = new Set<string>();
  const options = q.options.filter((o) => {
    const k = o.text.trim().toLowerCase();
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  if (options.length < 2 || options.filter((o) => o.correct).length !== 1) return null;
  // Seeded Fisher–Yates shuffle.
  let r = hash(seed + q.prompt);
  for (let i = options.length - 1; i > 0; i--) {
    r = Math.imul(r ^ (r >>> 15), 2246822507) >>> 0;
    const j = r % (i + 1);
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { ...q, options };
}

export function memoryText(tag: string, sentence: string) {
  return `[${tag}] ${sentence}`;
}

export function parseMemoryTag(text: string): string | null {
  return /^\[([^\]]+)\]/.exec(text)?.[1] ?? null;
}

/** A misconception "keeps coming back" when this student has shown it at least twice before on the concept. */
export function isRepeatMisconception(tag: string, memories: { text: string; weight: number }[]): boolean {
  if (!tag) return false;
  return memories.some((m) => parseMemoryTag(m.text) === tag && m.weight >= 2);
}
