/** URL- and id-safe slug: lowercase ascii/devanagari letters, digits and dashes. */
export function slugify(s: string, max = 40): string {
  return (
    s
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, max) || "item"
  );
}
