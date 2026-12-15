import { describe, expect, it } from "vitest";
import { chunkPages } from "./chunk";

describe("chunkPages", () => {
  it("labels each page", () => {
    const r = chunkPages(["alpha", "beta", "gamma"]);
    expect(r.text).toBe("[page 1]\nalpha\n\n[page 2]\nbeta\n\n[page 3]\ngamma");
    expect(r).toMatchObject({ pagesUsed: 3, truncated: false, empty: false });
  });
  it("flags PDFs with no readable text", () => {
    expect(chunkPages(["  ", "\n\t", ""]).empty).toBe(true);
  });
  it("caps the number of pages", () => {
    const r = chunkPages(Array.from({ length: 70 }, (_, i) => `p${i + 1}`));
    expect(r).toMatchObject({ pagesUsed: 60, truncated: true });
    expect(r.text).toContain("[page 60]");
    expect(r.text).not.toContain("[page 61]");
  });
  it("cuts long text at a page boundary", () => {
    const big = "x".repeat(50_000);
    const r = chunkPages([big, big, big]);
    expect(r).toMatchObject({ pagesUsed: 2, truncated: true });
    expect(r.text.endsWith("x")).toBe(true);
  });
  it("skips blank pages but keeps original page numbers", () => {
    const r = chunkPages(["one", "   ", "three"]);
    expect(r.text).toBe("[page 1]\none\n\n[page 3]\nthree");
  });
});
