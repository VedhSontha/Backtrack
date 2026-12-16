/** Pilot study helpers: objective scoring, anonymous labels and honest summaries. */

export type PilotMCQ = { id: string; nodeId: string; prompt: string; options: string[]; answer: number };
export type Score = { correct: number; total: number; pct: number };
export type Feedback = { diagnosis: "yes" | "partly" | "no"; comment?: string };
export type RunLite = {
  participant_label: string;
  pre: Score | null;
  post: Score | null;
  root_name: string | null;
  confident_misconceptions: string[];
  feedback: Feedback | null;
  completed_at: string | null;
};

export function scoreTest(test: PilotMCQ[], picks: Record<string, number>): Score {
  const correct = test.filter((q) => picks[q.id] === q.answer).length;
  return { correct, total: test.length, pct: test.length ? Math.round((correct / test.length) * 100) : 0 };
}

/** A small seeded random generator (mulberry32), so the same pilot always gets the same order. */
function seeded(seed: string): () => number {
  let a = 2166136261;
  for (let i = 0; i < seed.length; i++) a = Math.imul(a ^ seed.charCodeAt(i), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Moves each question's options around so the right answers are spread evenly over A–D (an AI draft often
 * puts the right answer first, which participants could spot). The answer key moves with the right option.
 */
export function shuffleQuiz(test: PilotMCQ[], seed: string): PilotMCQ[] {
  const rand = seeded(seed);
  const shuffle = <T,>(xs: T[]): T[] => {
    for (let i = xs.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [xs[i], xs[j]] = [xs[j], xs[i]];
    }
    return xs;
  };
  // Deal the places for the right answers out evenly (A, B, C, D, A, B…), in a random order.
  const places = shuffle(test.map((_, i) => i % 4));
  return test.map((q, i) => {
    const wrong = shuffle(q.options.filter((_, j) => j !== q.answer));
    const at = places[i] % q.options.length;
    return { ...q, options: [...wrong.slice(0, at), q.options[q.answer], ...wrong.slice(at)], answer: at };
  });
}

export function nextLabel(existing: string[]): string {
  const max = existing.reduce((m, l) => Math.max(m, Number(/^P(\d+)$/.exec(l)?.[1] ?? 0)), 0);
  return `P${max + 1}`;
}

/**
 * The concept with the most wrong answers; ties go to the more foundational (lower depth) concept.
 * Null when nothing was wrong: a perfect score shows no weak concept, so the student picks the topic instead.
 */
export function weakestNode(test: PilotMCQ[], picks: Record<string, number>, depth: Record<string, number>): string | null {
  const wrong = new Map<string, number>();
  for (const q of test) if (picks[q.id] !== q.answer) wrong.set(q.nodeId, (wrong.get(q.nodeId) ?? 0) + 1);
  return [...wrong.entries()].sort((a, b) => b[1] - a[1] || (depth[a[0]] ?? 99) - (depth[b[0]] ?? 99))[0]?.[0] ?? null;
}

const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);

/** Every run counts toward n; only runs with both tests count toward averages and the improved/same/worse split. */
export function pilotSummary(runs: RunLite[]) {
  const done = runs.filter((r) => r.pre && r.post) as (RunLite & { pre: Score; post: Score })[];
  const avgPre = avg(done.map((r) => r.pre.pct));
  const avgPost = avg(done.map((r) => r.post.pct));
  return {
    n: runs.length,
    completed: done.length,
    avgPre,
    avgPost,
    avgChange: done.length ? avgPost - avgPre : 0,
    improved: done.filter((r) => r.post.correct > r.pre.correct).length,
    same: done.filter((r) => r.post.correct === r.pre.correct).length,
    worse: done.filter((r) => r.post.correct < r.pre.correct).length,
  };
}

function cell(v: string | number | null | undefined): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(runs: RunLite[]): string {
  const head = "participant,pre_correct,pre_total,pre_pct,post_correct,post_total,post_pct,change_pct,root_cause,confident_misconceptions,diagnosis_right,comment,completed";
  const rows = runs.map((r) =>
    [
      r.participant_label,
      r.pre?.correct, r.pre?.total, r.pre?.pct,
      r.post?.correct, r.post?.total, r.post?.pct,
      r.pre && r.post ? r.post.pct - r.pre.pct : null,
      r.root_name,
      r.confident_misconceptions.join("; "),
      r.feedback?.diagnosis,
      r.feedback?.comment,
      r.completed_at ? "yes" : "no",
    ].map(cell).join(","),
  );
  return [head, ...rows].join("\n");
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function pilotCode(rand: () => number = Math.random): string {
  return Array.from({ length: 6 }, () => ALPHABET[Math.floor(rand() * ALPHABET.length)]).join("");
}
