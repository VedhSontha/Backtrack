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

/** Citations a student can trust: only pages whose text was actually given to write the lesson, sorted, no repeats. */
export function validCites(cites: number[], givenText: string): number[] {
  const given = new Set([...givenText.matchAll(/^\[page (\d+)\]/gm)].map((m) => Number(m[1])));
  return [...new Set(cites)].filter((p) => given.has(p)).sort((a, b) => a - b);
}
