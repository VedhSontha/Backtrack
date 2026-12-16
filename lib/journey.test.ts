import { describe, expect, it } from "vitest";
import { journey, type Attempt, type JourneyInput } from "./journey";

const names: Record<string, string> = { slope: "Slope", fractions: "Fractions", algebra: "Rearranging equations" };
const name = (id: string) => names[id] ?? id;
const phrase = (id: string) => name(id).toLowerCase();
const run = (input: JourneyInput) => journey(input, name, phrase);
const sure = (nodeId: string, correct = true): Attempt => ({ nodeId, correct, confidence: "sure" });
const notSure = (nodeId: string): Attempt => ({ nodeId, correct: true, confidence: "unsure" });
const failedChecks = { total: 2, right: 0, sure: 0, passed: false };
const passedChecks = { total: 2, right: 2, sure: 2, passed: true };

// Found a fractions gap under slope, both lesson checks right and sure, then a new slope question right and sure.
const fixed: JourneyInput = {
  target: "slope",
  found: { kind: "gap", focus: "fractions", why: ["Adds the tops and adds the bottoms."] },
  lesson: passedChecks,
  retest: { attempts: [sure("slope")], results: { slope: "understood" }, root: null },
};
// The lesson covered the target itself: the diagnosis put the trouble in slope.
const onTarget: JourneyInput = { ...fixed, found: { kind: "gap", focus: "slope", why: [] } };

describe("journey", () => {
  // Breaks if the summary claims a fix without a held-up lesson and a right, sure answer on the target.
  it("calls a hidden gap fixed when the lesson held and a new question on the target was right and sure", () => {
    const j = run(fixed);
    expect(j.verdict).toBe("fixed");
    expect(j.headline).toBe("You found and fixed a hidden gap.");
    expect(j.before).toBe("You were stuck on slope because of a gap further down: fractions.");
    expect(j.why).toBe("Adds the tops and adds the bottoms.");
    expect(j.practised).toBe("Fractions: 2 of 2 checks right.");
    expect(j.after).toEqual(["You solved a new slope question, and you were sure."]);
    expect(j.note).toBeNull();
    expect(j.next).toBeNull();
  });

  // 0 of 2 checks, Continue anyway, one right answer on slope. It must not end in "fixed".
  it("doesn't call it fixed after failed checks when the foundation is wrong again", () => {
    const j = run({ ...fixed, lesson: failedChecks, retest: { attempts: [sure("fractions", false), sure("fractions", false), sure("slope")], results: { fractions: "gap", slope: "understood" }, root: "fractions" } });
    expect(j.verdict).toBe("not-yet");
    expect(j.headline).toBe("You need a bit more work on fractions.");
    expect(j.practised).toBe("Fractions: 0 of 2 checks right.");
    expect(j.after).toEqual(["Two new fractions questions: wrong both times.", "You solved a new slope question, and you were sure."]);
    expect(j.note).toBe("Your new slope answer was right, but with fractions still missing it may not hold yet.");
    expect(j.next).toBe("fractions");
  });

  // Breaks if failed checks are forgotten when the foundation wasn't asked about again.
  it("doesn't trust a foundation whose checks failed and that wasn't asked about again", () => {
    const j = run({ ...fixed, lesson: failedChecks });
    expect(j.verdict).toBe("not-yet");
    expect(j.headline).toBe("You need a bit more work on fractions.");
  });

  // The latest evidence wins: failed checks, then a new foundation question right and sure.
  it("accepts a foundation that failed its checks when a new question on it was right and sure", () => {
    const j = run({ ...fixed, lesson: failedChecks, retest: { attempts: [sure("fractions"), sure("slope")], results: { fractions: "understood", slope: "understood" }, root: null } });
    expect(j.verdict).toBe("fixed");
    expect(j.practised).toBe("Fractions: 0 of 2 checks right.");
    expect(j.after).toEqual(["You solved a new fractions question, and you were sure.", "You solved a new slope question, and you were sure."]);
  });

  // Breaks if a "Not sure" answer is ever reported as sure, or counted as a full fix.
  it("says when a right answer wasn't sure, and calls that nearly there", () => {
    const j = run({ ...fixed, lesson: { total: 2, right: 2, sure: 1, passed: true }, retest: { attempts: [notSure("slope")], results: { slope: "shaky" }, root: null } });
    expect(j.verdict).toBe("nearly");
    expect(j.headline).toBe("You're solid on fractions, and nearly there with slope.");
    expect(j.practised).toBe("Fractions: 2 of 2 checks right, one of them without being sure.");
    expect(j.after).toEqual(["You solved a new slope question, but you weren't sure."]);
    expect(j.next).toBe("slope");
  });

  // Breaks if a foundation that's only shaky on the new question is called solid.
  it("calls a foundation that was right but not sure on the new question nearly there", () => {
    const j = run({ ...fixed, lesson: failedChecks, retest: { attempts: [notSure("fractions"), sure("slope")], results: { fractions: "shaky", slope: "understood" }, root: null } });
    expect(j.verdict).toBe("nearly");
    expect(j.headline).toBe("You're nearly there with fractions.");
    expect(j.note).toBe("Your new slope answer was right; it should hold once you're solid on fractions too.");
    expect(j.next).toBe("fractions");
  });

  // Breaks if the target is called fixed while it's still wrong.
  it("says the target needs its own practice when the foundation held but the target is still wrong", () => {
    const j = run({ ...fixed, retest: { attempts: [sure("slope", false), sure("slope", false)], results: { slope: "gap" }, root: "slope" } });
    expect(j.verdict).toBe("not-yet");
    expect(j.headline).toBe("You're solid on fractions, but you need practice on slope itself.");
    expect(j.after).toEqual(["Two new slope questions: wrong both times."]);
    expect(j.next).toBe("slope");
  });

  // Breaks if a slip or uncertainty is ever described as a gap that was found and fixed.
  it("never claims a gap was fixed when the first diagnosis found no gap", () => {
    const j = run({ ...fixed, found: { kind: "slip", focus: "slope", why: [] } });
    expect(j.verdict).toBe("fixed");
    expect(j.headline).toBe("You're solid on slope now.");
    expect(j.before).toBe("You got a slope question wrong, then the next one right.");
    expect(j.why).toBeNull();
  });

  it("names the target itself when the trouble was there", () => {
    const j = run(onTarget);
    expect(j.headline).toBe("You found the gap and fixed it.");
    expect(j.before).toBe("The trouble was in slope itself, not further down.");
  });

  // The reviewer's case: both slope checks failed, then one right slope answer showed "You found the gap and fixed it".
  it("needs more than one right answer when the lesson on the target itself failed its checks", () => {
    const j = run({ ...onTarget, lesson: failedChecks });
    expect(j.verdict).toBe("nearly");
    expect(j.headline).toBe("You're nearly there with slope.");
    expect(j.note).toBe("Your practice checks were 0 of 2, so one right answer isn't enough to call it fixed yet.");
    expect(j.next).toBe("slope");
  });

  it("calls it fixed when two new questions on the target were right and sure after failed checks", () => {
    const j = run({ ...onTarget, lesson: failedChecks, retest: { attempts: [sure("slope"), sure("slope")], results: { slope: "understood" }, root: null } });
    expect(j.verdict).toBe("fixed");
    expect(j.headline).toBe("You found the gap and fixed it.");
    expect(j.after).toEqual(["You solved two new slope questions, and you were sure both times."]);
  });

  // The reviewer's second case: the diagnosis found slope, the slope checks passed, and the retest then found
  // fractions missing underneath. Fractions has to come first, not slope again.
  it("puts a gap the retest found underneath first", () => {
    const j = run({
      ...onTarget,
      retest: {
        attempts: [sure("slope", false), sure("slope", false), sure("fractions", false), sure("fractions", false), sure("algebra")],
        results: { slope: "gap", fractions: "gap", algebra: "understood" },
        root: "fractions",
      },
    });
    expect(j.verdict).toBe("not-yet");
    expect(j.headline).toBe("This time the questions found another gap, under slope: fractions.");
    expect(j.note).toBe("Learning fractions first gives slope something solid to build on.");
    expect(j.next).toBe("fractions");
  });

  // Breaks if a second round, on questions the demo had to reuse, is reported as fresh proof of a fix.
  it("in a second round, says the questions were seen before and doesn't confirm the fix", () => {
    const j = run({ ...fixed, round: 2 });
    expect(j.verdict).toBe("nearly");
    expect(j.headline).toBe("You got fractions and slope right, on questions you'd seen before.");
    expect(j.practised).toBe("Fractions: 2 of 2 checks right, on try 2 with the same checks.");
    expect(j.after).toEqual(["You solved a slope question you'd seen before, and you were sure."]);
    expect(j.note).toBe("The demo reuses its questions, so this can't confirm the fix. With your own notes, Backtrack writes new questions every round.");
    expect(j.next).toBeNull();
  });

  it("in a second round, still says what's missing", () => {
    const j = run({ ...fixed, round: 2, retest: { attempts: [sure("slope", false), sure("slope", false)], results: { slope: "gap" }, root: "slope" } });
    expect(j.verdict).toBe("not-yet");
    expect(j.after).toEqual(["Two slope questions you'd seen before: wrong both times."]);
  });

  // Breaks if the summary describes anything the student wasn't asked in the retest.
  it("describes only the questions answered in the retest, in order", () => {
    const j = run({ ...fixed, retest: { attempts: [sure("slope", false), sure("slope"), sure("fractions")], results: { slope: "shaky", fractions: "understood" }, root: null } });
    expect(j.after).toEqual(["Two new slope questions: wrong, then right.", "You solved a new fractions question, and you were sure."]);
  });

  // Breaks if a concept name gets a verb that only fits some names ("Fractions is nearly there").
  it("never puts a concept name in front of is or isn't", () => {
    const all = [
      run(fixed),
      run({ ...fixed, lesson: failedChecks }),
      run({ ...fixed, retest: { attempts: [notSure("slope")], results: { slope: "shaky" }, root: null } }),
      run({ ...fixed, lesson: failedChecks, retest: { attempts: [notSure("fractions"), sure("slope")], results: { fractions: "shaky", slope: "understood" }, root: null } }),
      run({ ...onTarget, lesson: failedChecks }),
    ];
    for (const j of all) for (const line of [j.headline, j.before, j.note ?? "", ...j.after]) expect(line).not.toMatch(/\b(fractions|slope),? (is|isn't|wasn't|still needs)\b/i);
  });
});
