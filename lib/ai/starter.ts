import type { MapLink, MapNode } from "@/lib/graph/types";

const filler = /^(the|and|with|of|for|these?|when|how|this|that|which|from|into|notes?|pages?|chapter|unit|section|figure|table|module|example|study guide|contents|summary|questions?|answers?|introduction|copyright|index|endsem|www|https?)\b$/i;
const words = (s: string) => s.toLowerCase().match(/[\p{L}][\p{L}\p{M}\d-]{2,}/gu)?.filter(w => !filler.test(w)) ?? [];
const short = (s: string, n: number) => s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…";

type Topic = { name: string; summary: string; pages: Set<number>; rank: number; order: number };

// Extract real text only. Newlines and [page n] markers come from the PDF reader.
export function starterMap(notes: string, subject: string) {
  let page = 0;
  const topics = new Map<string, Topic>();
  const add = (name: string, text: string, rank: number) => {
    name = name.trim().replace(/[:.]+$/, "");
    if (!page || name.length < 2 || name.length > 60 || !/\p{L}/u.test(name) ||
      filler.test(name) || name.split(/\s+/).length > 8 || /@|https?:|\.{3}|[<>{}"“”]/i.test(name) || /^pages?\s*\d/i.test(name)) return;
    // Headings only: no code lines, no half-sentences cut by the PDF ("So the"), no stray lowercase words.
    if (rank >= 3 && (/[;=]/.test(name) || (name.match(/\(/g)?.length ?? 0) !== (name.match(/\)/g)?.length ?? 0) ||
      /\s(the|a|an|of|to|and|or|in|on|for|with|is|are)$/i.test(name) || /^\p{Ll}\S*$/u.test(name))) return;
    const id = name.toLowerCase();
    const topic = topics.get(id) ?? { name, pages: new Set<number>(), summary: short(text, 240), rank, order: topics.size };
    topic.pages.add(page);
    if (rank > topic.rank) Object.assign(topic, { rank, summary: short(text, 240) });
    topics.set(id, topic);
  };
  const lines = notes.split(/\n+|(?<=[.!?])\s+(?=\p{Lu})/u).map(s => s.replace(/\s+/g, " ").trim()).filter(Boolean);
  // Repeated words are only a last resort: counted alongside headings, common words like "theory" or
  // "registers" pile up page hits and push the real headings out.
  const wordHits: [string, string, number][] = [];
  // A line repeated on most pages is a running header or footer, and a line ending in a page number is a
  // contents entry: neither is a topic. Each page's text is kept to rank topics by how often they come up.
  const seen = new Map<string, Set<number>>();
  const pageText = new Map<number, string>();
  for (const line of lines) {
    const marker = /^\[page (\d+)\]/.exec(line);
    if (marker) { page = Number(marker[1]); continue; }
    if (!page) continue;
    (seen.get(line) ?? seen.set(line, new Set()).get(line)!).add(page);
    pageText.set(page, (pageText.get(page) ?? "") + " " + line.toLowerCase());
  }
  const pageCount = pageText.size;
  const repeated = new Set([...seen].filter(([, on]) => pageCount >= 4 && on.size >= pageCount * 0.6).map(([line]) => line));
  page = 0;
  for (const [i, line] of lines.entries()) {
    const marker = /^\[page (\d+)\]/.exec(line);
    if (marker) { page = Number(marker[1]); continue; }
    if (/^===/.test(line) || !page || repeated.has(line) || /\s\d{1,3}$/.test(line)) continue;
    const clean = line.replace(/^(?:[•#*-]+\s*|(?:(?:unit|chapter|module|section)\s+)?\d+(?:\.\d+)*[.):–-]?\s+)/i, "");
    const definition = /^(.{2,60}?)(?:\s+is\s+|\s+are\s+|\s+means\s+|\s+refers to\s+|:\s*|\s+[–—-]\s+)(.{6,})$/i.exec(clean);
    // A one-word "definition" is usually a question ("What is…") or a label ("ADDS: …"), not a topic.
    if (definition && definition[1].trim().split(/\s+/).length >= 2) add(definition[1], clean, 5);
    const next = lines[i+1];
    if (clean.length <= 60 && !/[.!?]$/.test(clean) && next && !/^(?:\[page |===)/.test(next))
      add(clean, next, clean !== line || /[:\p{Lu}]/u.test(clean) ? 4 : 3);
    for (const word of new Set(words(clean))) if (word.length >= 4) wordHits.push([word, clean, page]);
  }
  // Sparse formatting or a single paragraph: rank repeated subject words.
  if ([...topics.values()].filter(t => t.rank >= 3).length < 3) {
    for (const [word, text, at] of wordHits) { page = at; add(word, text, 1); }
  }
  // Topics the notes keep discussing come first: a contents entry or a one-off line is mentioned once or twice.
  // Whole-word matches only (or "do" would match every page), and a recurring multi-word heading outranks a
  // stray one-word table cell.
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const mentions = new Map([...topics.values()].map(t => {
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escape(t.name.toLowerCase())}(?![\\p{L}\\p{N}])`, "u");
    const pages = [...pageText.values()].filter(text => pattern.test(text)).length;
    return [t, pages * Math.min(3, t.name.split(/\s+/).length)] as const;
  }));
  const ranked = [...topics.values()].sort((a,b) => b.rank - a.rank || b.pages.size - a.pages.size || a.order - b.order);
  const headings = ranked.filter(t => t.rank >= 3 && t.name.replace(/[^\p{L}]/gu, "").length >= 4)
    .sort((a,b) => mentions.get(b)! - mentions.get(a)! || b.rank - a.rank || a.order - b.order);
  const selected = headings.length >= 3 ? headings : ranked.slice(0, 10);
  if (selected.length < 3) return null;
  const nodes: MapNode[] = selected.slice(0, 30).sort((a,b) => a.order - b.order).map((t,i) => ({
    id: "starter-" + (i+1), name: t.name, summary: t.summary, fromNotes: true, pages: [...t.pages].slice(0,6),
  }));
  // Only connect a term to later text that mentions it. Page order alone is not a prerequisite.
  const links: MapLink[] = [];
  for (const [i, target] of nodes.entries()) {
    const text = new Set(words(target.name + " " + target.summary));
    const sources = nodes.slice(0,i).filter(source => {
      const terms = words(source.name);
      return terms.length && terms.every(term => text.has(term));
    });
    for (const source of sources.slice(-3)) links.push({ source: source.id, target: target.id, strength: 0.35 });
  }
  return { title: short("Starter map · " + subject, 80), nodes, links };
}
