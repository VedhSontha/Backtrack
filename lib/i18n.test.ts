import { describe, expect, it } from "vitest";
import { translate, isLang } from "./i18n";

describe("translate", () => {
  it("returns English when lang is en", () => {
    expect(translate("en", "Subjects", "विषय")).toBe("Subjects");
  });
  it("returns Hindi when lang is hi", () => {
    expect(translate("hi", "Subjects", "विषय")).toBe("विषय");
  });
  it("falls back to English when the Hindi string is empty", () => {
    expect(translate("hi", "Subjects", "")).toBe("Subjects");
  });
});

describe("isLang", () => {
  it("accepts only en and hi", () => {
    expect(isLang("en")).toBe(true);
    expect(isLang("hi")).toBe(true);
    expect(isLang("fr")).toBe(false);
    expect(isLang(null)).toBe(false);
  });
});
