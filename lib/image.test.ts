import { describe, expect, it } from "vitest";
import { imageProblem, isSupportedImage } from "./image";

describe("isSupportedImage", () => {
  it.each(["image/jpeg", "image/png", "image/webp"])("accepts %s", (t) => expect(isSupportedImage(t)).toBe(true));
  it.each(["image/gif", "image/heic", "application/pdf", ""])("rejects %s", (t) => expect(isSupportedImage(t)).toBe(false));
});

describe("imageProblem", () => {
  it("asks iPhone users for a JPG", () => {
    expect(imageProblem({ type: "image/heic", size: 1000, name: "IMG_1.HEIC" })).toBe("Please use a JPG or PNG photo.");
    expect(imageProblem({ type: "", size: 1000, name: "IMG_1.heic" })).toBe("Please use a JPG or PNG photo.");
  });
  it("rejects huge files", () => {
    expect(imageProblem({ type: "image/jpeg", size: 30 * 1024 * 1024, name: "a.jpg" })).toMatch(/too large/);
  });
  it("is fine for a normal photo", () => {
    expect(imageProblem({ type: "image/jpeg", size: 2_000_000, name: "a.jpg" })).toBeNull();
  });
});
