import { describe, expect, it } from "vitest";
import { isRepeatMisconception, memoryText, parseMemoryTag, tidyMCQ } from "./mcq";

const q = {
  prompt: "What is the slope from (0,0) to (2,4)?",
  explanation: "rise/run = 4/2",
  options: [
    { text: "2", correct: true, misconceptionTag: "", misconception: "" },
    { text: "1/2", correct: false, misconceptionTag: "run-over-rise", misconception: "Divides run by rise." },
    { text: "4", correct: false, misconceptionTag: "rise-only", misconception: "Uses only the rise." },
  ],
};

describe("tidyMCQ", () => {
  it("keeps every option and exactly one correct answer", () => {
    const t = tidyMCQ(q, "seed")!;
    expect(t.options.map((o) => o.text).sort()).toEqual(["1/2", "2", "4"]);
    expect(t.options.filter((o) => o.correct)).toHaveLength(1);
  });
  it("shuffles the same way for the same seed", () => {
    expect(tidyMCQ(q, "abc")!.options.map((o) => o.text)).toEqual(tidyMCQ(q, "abc")!.options.map((o) => o.text));
  });
  it("does not always leave the correct answer first", () => {
    const firsts = new Set(["a", "b", "c", "d", "e", "f", "g", "h"].map((s) => tidyMCQ(q, s)!.options.findIndex((o) => o.correct)));
    expect(firsts.size).toBeGreaterThan(1);
  });
  it("rejects a question with no correct answer or two", () => {
    expect(tidyMCQ({ ...q, options: q.options.map((o) => ({ ...o, correct: false })) }, "s")).toBeNull();
    expect(tidyMCQ({ ...q, options: q.options.map((o) => ({ ...o, correct: true })) }, "s")).toBeNull();
  });
  it("drops duplicate option texts", () => {
    const t = tidyMCQ({ ...q, options: [...q.options, { ...q.options[2] }] }, "s")!;
    expect(t.options).toHaveLength(3);
  });
});

describe("misconception memory", () => {
  it("stores the tag with the sentence and reads it back", () => {
    const text = memoryText("rise-only", "Uses only the rise.");
    expect(text).toBe("[rise-only] Uses only the rise.");
    expect(parseMemoryTag(text)).toBe("rise-only");
    expect(parseMemoryTag("no tag here")).toBeNull();
  });
  it("counts a misconception as repeating once it has been seen twice before", () => {
    const mems = [{ text: "[rise-only] Uses only the rise.", weight: 2 }, { text: "[run-over-rise] x", weight: 1 }];
    expect(isRepeatMisconception("rise-only", mems)).toBe(true);
    expect(isRepeatMisconception("run-over-rise", mems)).toBe(false);
    expect(isRepeatMisconception("", mems)).toBe(false);
  });
});
