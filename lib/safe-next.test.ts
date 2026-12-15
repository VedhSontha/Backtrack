import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext", () => {
  it("keeps in-app paths", () => {
    expect(safeNext("/app/subjects")).toBe("/app/subjects");
    expect(safeNext("/s/calc-1-abc123?x=1")).toBe("/s/calc-1-abc123?x=1");
  });
  it("falls back to /app for missing values", () => {
    expect(safeNext(null)).toBe("/app");
    expect(safeNext("")).toBe("/app");
  });
  it("rejects other sites and protocol tricks", () => {
    expect(safeNext("https://evil.example")).toBe("/app");
    expect(safeNext("//evil.example")).toBe("/app");
    expect(safeNext("/\\evil.example")).toBe("/app");
    expect(safeNext("javascript:alert(1)")).toBe("/app");
  });
});
