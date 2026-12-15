export type Chunked = { text: string; pagesUsed: number; truncated: boolean; empty: boolean };

/** Joins extracted PDF pages into `[page n]` blocks, within page and character caps. */
export function chunkPages(pages: string[], caps = { maxPages: 60, maxChars: 120_000 }): Chunked {
  const blocks: string[] = [];
  let chars = 0;
  let pagesUsed = 0;
  let truncated = pages.length > caps.maxPages;
  let anyText = false;

  for (let i = 0; i < Math.min(pages.length, caps.maxPages); i++) {
    const body = pages[i].replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    if (!body) continue;
    anyText = true;
    const block = `[page ${i + 1}]\n${body}`;
    const extra = block.length + (blocks.length ? 2 : 0);
    if (chars + extra > caps.maxChars) {
      truncated = true;
      break;
    }
    blocks.push(block);
    chars += extra;
    pagesUsed = i + 1;
  }
  return { text: blocks.join("\n\n"), pagesUsed, truncated, empty: !anyText };
}
