import { describe, expect, it } from "vitest";
import { nextMastery } from "./mastery";
import type { Mastery } from "./graph/types";

describe("nextMastery", () => {
  const all: Mastery[] = ["untested", "green", "amber", "gap"];
  it.each(all)("latest evidence wins from %s", (prev) => {
    expect(nextMastery(prev, "correct")).toBe("green");
    expect(nextMastery(prev, "partial")).toBe("amber");
    expect(nextMastery(prev, "wrong")).toBe("gap");
  });
});
