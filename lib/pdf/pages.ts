/** Pulls the cited `[page n]` blocks out of chunked notes, in page order, within a character cap. */
export function pickPages(text: string, pages: number[], maxChars = 12_000): string {
  const blocks = text.split(/\n{2,}(?=\[page \d+\]\n)/);
  const want = new Set(pages);
  const chosen = want.size ? blocks.filter((b) => want.has(Number(/^\[page (\d+)\]/.exec(b)?.[1]))) : blocks;
  let out = "";
  for (const b of chosen) {
    const next = out ? `${out}\n\n${b}` : b;
    if (next.length > maxChars) {
      if (!out) out = b.slice(0, maxChars);
      break;
    }
    out = next;
  }
  return out;
}
