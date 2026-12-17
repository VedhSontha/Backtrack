import type { Turn } from "./teachback";

/** Words that say "I don't get this" (English and common Hinglish), matched inside one clause. */
const DOUBT =
  /\b(not (?:really |quite |too |very |that |so |fully |100% )?(?:sure|confident|clear)|unsure|unclear|no idea|confus\w*|struggl\w*|shaky|forg[eo]t\w*|(?:don't|dont|do not|didn't|didnt|never) (?:really |fully |quite )?(?:understand|understood|get|got|know)|haven't (?:learnt|learned|studied|understood)|lost (?:on|with)|weak (?:at|in|on)|need to (?:revise|review|study)|samajh nahi|pata nahi)\b/;

/** Clause breaks: a doubt and a concept must share one, so "not sure, but I think voltage…" is only hedging. */
const CLAUSE = /[.!?;\n]+|\b(?:but|though|although|however)\b/;

const STOP = new Set(["the", "of", "in", "and", "a", "an", "to", "for", "on", "with", "vs", "its", "is", "s"]);

/** Lowercase word stems: drops possessive and plural endings so "Kirchhoff's" ~ "kirchhoff", "resistors" ~ "resistor". */
function stems(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !STOP.has(w))
    .map((w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w));
}

/**
 * Concepts on the map the student said they were unsure about while teaching back `currentId`.
 * Deterministic, no AI: a clause with a doubt phrase that names the concept (every word of its name, in any order,
 * or a 5+ letter word that no other concept on the map uses). Map order, each once, at most three.
 */
export function doubtedConcepts(turns: Turn[], concepts: { id: string; name: string }[], currentId: string): string[] {
  const names = concepts.map((c) => ({ id: c.id, words: [...new Set(stems(c.name))] }));
  const uses = new Map<string, number>();
  for (const n of names) for (const w of n.words) uses.set(w, (uses.get(w) ?? 0) + 1);

  const clauses = turns
    .filter((t) => t.role === "student")
    .flatMap((t) => t.text.replace(/[‘’]/g, "'").toLowerCase().split(CLAUSE))
    .filter((c) => DOUBT.test(c))
    .map((c) => new Set(stems(c)));

  const named = (words: string[], clause: Set<string>) =>
    words.length > 0 &&
    (words.every((w) => clause.has(w)) || words.some((w) => w.length >= 5 && uses.get(w) === 1 && clause.has(w)));

  return names
    .filter((n) => n.id !== currentId && clauses.some((c) => named(n.words, c)))
    .map((n) => n.id)
    .slice(0, 3);
}
