import type { CheckSummary } from "@/lib/checks";
import type { Confidence, NodeResult, Outcome } from "@/lib/rootcause/engine";

export type Attempt = { nodeId: string; correct: boolean; confidence: Confidence };

export type JourneyInput = {
  target: string;
  /** What the first diagnosis found, the concept the lesson then covered, and what the wrong answers there suggested. */
  found: { kind: Exclude<Outcome["kind"], "clear">; focus: string; why: string[] };
  lesson: CheckSummary;
  /** The retest: every answer in order, what the engine concluded about each concept, and the root cause it found. */
  retest: { attempts: Attempt[]; results: Record<string, NodeResult>; root: string | null };
  /** Which lesson-and-retest round this is. The demo has one set of checks and retest questions per concept, so
   *  from round 2 on they repeat: still worth practising, but no longer proof of anything. */
  round?: number;
};

export type Journey = {
  verdict: "fixed" | "nearly" | "not-yet";
  headline: string;
  before: string;
  /** What the first wrong answers suggested, if there were any. */
  why: string | null;
  practised: string;
  /** One line per concept answered in the retest, in order. */
  after: string[];
  /** A caution when the answers pull two ways, or why the next step changed. */
  note: string | null;
  /** The concept to learn next: a gap found further down, else the one underneath if it isn't solid yet, else
   *  the target; null once it's fixed. */
  next: string | null;
};

/**
 * The student's way through the demo: what the diagnosis found, how the lesson's checks went, and how the new
 * questions went. Every line is built from their own answers, and the latest evidence on a concept wins.
 * `phrase` gives a concept's name as it reads mid-sentence ("fractions", "the chain rule"). Sentences never hang
 * a verb on a concept name, so plural names ("Related rates") read as well as singular ones.
 */
export function journey({ target, found, lesson, retest, round = 1 }: JourneyInput, name: (id: string) => string, phrase: (id: string) => string = name): Journey {
  const t = phrase(target);
  const F = name(found.focus);
  const f = phrase(found.focus);
  const rT = retest.results[target];
  const rF = retest.results[found.focus];
  const seen = round > 1;

  const before =
    found.kind === "gap"
      ? found.focus === target
        ? `The trouble was in ${t} itself, not further down.`
        : `You were stuck on ${t} because of a gap further down: ${f}.`
      : found.kind === "slip"
        ? `You got a ${f} question wrong, then the next one right.`
        : `You got ${f} right, but you weren't sure.`;

  const unsureRight = lesson.right - lesson.sure;
  const practised = `${F}: ${lesson.right} of ${lesson.total} checks right${unsureRight > 0 ? `, ${unsureRight === 1 ? "one" : unsureRight} of them without being sure` : ""}${seen ? `, on try ${round} with the same checks` : ""}.`;

  const after = [...new Set(retest.attempts.map((a) => a.nodeId))].map((id) => describe(phrase(id), retest.attempts.filter((a) => a.nodeId === id), seen));

  let verdict: Journey["verdict"];
  let headline: string;
  let note: string | null = null;
  let next: string | null;
  const targetRight = rT === "understood" || rT === "shaky";
  const deeper = retest.root && retest.root !== found.focus && retest.root !== target ? retest.root : null;
  if (deeper) {
    // The new questions found a gap further down than the lesson's concept: that comes first now.
    [verdict, headline, next] = ["not-yet", `This time the questions found another gap, under ${t}: ${phrase(deeper)}.`, deeper];
    note = `Learning ${phrase(deeper)} first gives ${t} something solid to build on.`;
  } else if (found.focus === target) {
    // The lesson covered the target itself: the new questions on it decide. After checks that failed, one right
    // answer isn't enough: it takes two, both right and sure.
    const sureRight = retest.attempts.filter((a) => a.nodeId === target && a.correct && a.confidence === "sure").length;
    if (rT === "understood" && (lesson.passed || sureRight >= 2)) {
      [verdict, headline, next] = ["fixed", found.kind === "gap" ? "You found the gap and fixed it." : `You're solid on ${t} now.`, null];
    } else if (targetRight) {
      [verdict, headline, next] = ["nearly", `You're nearly there with ${t}.`, target];
      if (rT === "understood") note = `Your practice checks were ${lesson.right} of ${lesson.total}, so one right answer isn't enough to call it fixed yet.`;
    } else [verdict, headline, next] = ["not-yet", `You need a bit more work on ${t}.`, target];
  } else if (rF === "gap" || (!rF && !lesson.passed)) {
    [verdict, headline, next] = ["not-yet", `You need a bit more work on ${f}.`, found.focus];
    if (targetRight) note = `Your new ${t} answer was right, but with ${f} still missing it may not hold yet.`;
  } else if (rF === "shaky") {
    [verdict, headline, next] = ["nearly", `You're nearly there with ${f}.`, found.focus];
    if (targetRight) note = `Your new ${t} answer was right; it should hold once you're solid on ${f} too.`;
  } else {
    // The concept underneath is in place: its checks held, or a new question on it was right and sure.
    [verdict, headline] =
      rT === "understood" ? ["fixed", found.kind === "gap" ? "You found and fixed a hidden gap." : `You're solid on ${f}, and on ${t} too.`]
      : rT === "shaky" ? ["nearly", `You're solid on ${f}, and nearly there with ${t}.`]
      : rT === "gap" ? ["not-yet", `You're solid on ${f}, but you need practice on ${t} itself.`]
      : ["nearly", `You're solid on ${f}.`];
    next = rT === "understood" ? null : target;
  }
  if (seen && verdict === "fixed") {
    // Right answers on repeated questions can't confirm a fix.
    verdict = "nearly";
    headline = found.focus === target ? `You got ${t} right, on questions you'd seen before.` : `You got ${f} and ${t} right, on questions you'd seen before.`;
    note = "The demo reuses its questions, so this can't confirm the fix. With your own notes, Backtrack writes new questions every round.";
  }

  return { verdict, headline, before, why: found.kind === "unsure" ? null : found.why[0] ?? null, practised, after, note, next };
}

/** One concept's answers in the retest, in plain words: never calls a "Not sure" or a guess sure. */
function describe(c: string, attempts: Attempt[], seen: boolean): string {
  const [a] = attempts;
  const one = seen ? `a ${c} question you'd seen before` : `a new ${c} question`;
  if (attempts.length === 1) {
    if (a.correct && a.confidence === "sure") return `You solved ${one}, and you were sure.`;
    if (a.correct && a.confidence === "unsure") return `You solved ${one}, but you weren't sure.`;
    return `${one[0].toUpperCase()}${one.slice(1)}: ${word(a)}.`;
  }
  if (attempts.every((x) => x.correct && x.confidence === "sure")) return `You solved two ${seen ? `${c} questions you'd seen before` : `new ${c} questions`}, and you were sure both times.`;
  const two = seen ? `Two ${c} questions you'd seen before` : `Two new ${c} questions`;
  if (attempts.every((x) => !x.correct)) return `${two}: wrong both times.`;
  return `${two}: ${attempts.map(word).join(", then ")}.`;
}

function word(a: Attempt): string {
  if (!a.correct) return "wrong";
  return a.confidence === "sure" ? "right" : a.confidence === "unsure" ? "right but not sure" : "right on a guess";
}
