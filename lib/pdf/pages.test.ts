import { describe, expect, it } from "vitest";
import { pickPages } from "./pages";

const notes = "[page 1]\nIntro\n\n[page 2]\nSlope is rise over run\n\n[page 3]\nDerivatives";

describe("pickPages", () => {
  it("returns only the requested pages", () => {
    expect(pickPages(notes, [2])).toBe("[page 2]\nSlope is rise over run");
  });
  it("returns pages in order and ignores missing ones", () => {
    expect(pickPages(notes, [3, 9, 1])).toBe("[page 1]\nIntro\n\n[page 3]\nDerivatives");
  });
  it("falls back to the start of the notes when no page is cited", () => {
    expect(pickPages(notes, [], 14)).toBe("[page 1]\nIntro");
  });
  it("caps the length", () => {
    expect(pickPages(notes, [1, 2, 3], 20).length).toBeLessThanOrEqual(20);
  });
});
