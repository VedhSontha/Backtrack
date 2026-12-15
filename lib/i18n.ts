export type Lang = "en" | "hi";

export function isLang(v: unknown): v is Lang {
  return v === "en" || v === "hi";
}

export function translate(lang: Lang, en: string, hi: string): string {
  return lang === "hi" && hi.trim() ? hi : en;
}
