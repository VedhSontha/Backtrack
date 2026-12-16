/**
 * Layout rules for the 3D concept map: which way the levels run, how far apart concepts sit, and how to
 * frame the result. Distances are planned in screen pixels at a 1:1 zoom; the camera fit then scales them.
 */

type End = string | { id: string };
const idOf = (e: End) => (typeof e === "string" ? e : e.id);

/** Levels by the longest chain of prerequisites under each concept (the map library's rule), and the most concepts on one level. */
export function levelsOf(nodes: { id: string }[], links: { source: End; target: End }[]): { levels: number; widest: number } {
  const preds = new Map<string, string[]>(nodes.map((n) => [n.id, []]));
  for (const l of links) preds.get(idOf(l.target))?.push(idOf(l.source));
  const depth = new Map<string, number>();
  const visiting = new Set<string>();
  const levelOf = (id: string): number => {
    const known = depth.get(id);
    if (known !== undefined) return known;
    if (visiting.has(id)) return 0; // a loop; saved maps have none
    visiting.add(id);
    const v = Math.max(0, ...(preds.get(id) ?? []).filter((p) => preds.has(p)).map((p) => levelOf(p) + 1));
    visiting.delete(id);
    depth.set(id, v);
    return v;
  };
  const counts = new Map<number, number>();
  for (const n of nodes) {
    const v = levelOf(n.id);
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  return { levels: counts.size, widest: Math.max(0, ...counts.values()) };
}

export type LabelBox = { w: number; h: number; lines: 1 | 2 };

/** Average glyph width in em at the labels' weight, and the width (em) at which a label wraps onto a second line. */
const CHAR_EM = 0.58;
const WRAP_EM = 9.5;

/** The room a typical label needs (sized for the longer names, not the very longest), wrapping long names onto two lines. */
export function labelBox(names: string[], fontPx: number): LabelBox {
  const lens = names.map((n) => n.length).sort((a, b) => a - b);
  const typical = lens[Math.min(lens.length - 1, Math.floor(lens.length * 0.9))] ?? 8;
  const natural = typical * CHAR_EM * fontPx;
  const wrap = WRAP_EM * fontPx;
  const lines = natural > wrap ? 2 : 1;
  return { w: Math.floor(Math.min(natural, wrap) + 8), h: Math.round(lines * 1.2 * fontPx + 2), lines };
}

/** `crowded`: some level holds 4 or more concepts, so the map needs explicit spacing rather than a strong sideways push. */
export type Layout = { mode: "lr" | "bu"; levelGap: number; spread: number; crowded: boolean };

const MARGIN = 24;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Clip the anchor, never the text. Use the same adjusted bounds for collision checks. */
export function placeLabel(x: number, y: number, w: number, h: number, width: number, height: number, inset: number) {
  if (x < 0 || x > width || y < 0 || y > height || w > width - 12 || h > height - inset - 12) return null;
  const left = clamp(x - w / 2, 6, width - w - 6);
  const top = clamp(y, 6, height - inset - h - 6);
  return { box: [left, top, left + w, top + h], dx: left - x + w / 2, dy: top - y };
}

/**
 * Which way the levels run. "lr": levels are columns, foundations on the left. "bu": levels are rows,
 * foundations at the bottom. A sparse map (at most 3 concepts on a level) runs along a landscape frame so it
 * fills it, its few labels interleaving. A crowded map runs in rows, each level's labels side by side, unless
 * the frame is wide enough to give every level a label-wide column.
 */
export function chooseLayout({ levels, widest, width, height, label }: { levels: number; widest: number; width: number; height: number; label: LabelBox }): Layout {
  const colGap = label.w + 18;
  const rowGap = label.h + 22;
  const steps = Math.max(1, levels - 1);
  const crowded = widest >= 4;
  const landscape = width > height * 1.15;
  // A sparse map keeps the spacing it was tuned with: its few labels interleave, and wider gaps would only
  // flatten it into a thin band.
  if (!crowded) return { mode: landscape ? "lr" : "bu", levelGap: landscape ? 46 : 40, spread: 0, crowded };
  const roomAcross = levels * colGap + 2 * MARGIN <= width;
  if (landscape && (!crowded || roomAcross)) {
    const spread = clamp((height - 2 * MARGIN - label.h) / (widest - 1), rowGap, rowGap * 2.4);
    return { mode: "lr", levelGap: clamp((width - 2 * MARGIN - label.w) / steps, colGap, colGap * 1.4), spread, crowded };
  }
  // Compensate for width-limited zoom on phones by increasing the distance between rows.
  const fit = clamp((width - 2 * MARGIN - label.w) / ((widest - 1) * colGap), 0.25, 1);
  const gap = (height - 2 * MARGIN - label.h - 22) / (steps * fit);
  return { mode: "bu", levelGap: clamp(gap, rowGap, rowGap * 4.5), spread: colGap, crowded };
}

/** A crowded map can't show its labels side by side on a phone, so there it opens as the list (3D is one tap away). */
export function startsAsList({ crowded, narrow }: { crowded: boolean; narrow: boolean }): boolean {
  return crowded && narrow;
}

/** New positions for the concepts on one level so neighbours are at least `gap` apart, in the same order and around the same centre. */
export function spreadLevel(xs: number[], gap: number): number[] {
  const order = xs.map((x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]);
  const placed = order.map(([x]) => x);
  for (let i = 1; i < placed.length; i++) placed[i] = Math.max(placed[i], placed[i - 1] + gap);
  const shift = (xs.reduce((s, v) => s + v, 0) - placed.reduce((s, v) => s + v, 0)) / xs.length;
  const out = new Array<number>(xs.length);
  order.forEach(([, i], k) => (out[i] = placed[k] + shift));
  return out;
}

type SimNode = { [key: string]: unknown; x?: number; y?: number; vx?: number; vy?: number; fx?: number | null; fy?: number | null };

/**
 * A layout force that keeps concepts on the same level apart along the free axis, so their labels don't overlap.
 * Levels are read from the position the map library pins them to (fx across, fy in rows). `centre` also pulls
 * each level back towards the middle, so levels can't drift apart sideways and make the map wide and tiny.
 */
export function levelSpreadForce(axis: "x" | "y", levelAxis: "x" | "y", gap: number, strength = 0.5, centre = 0) {
  let nodes: SimNode[] = [];
  const v = axis === "x" ? "vx" : "vy";
  const force = (alpha?: number) => {
    void alpha;
    const rows = new Map<number, SimNode[]>();
    for (const n of nodes) {
      const level = Math.round(((levelAxis === "x" ? (n.fx ?? n.x) : (n.fy ?? n.y)) ?? 0) as number);
      const row = rows.get(level);
      if (row) row.push(n);
      else rows.set(level, [n]);
    }
    for (const row of rows.values()) {
      const xs = row.map((n) => (n[axis] ?? 0) as number);
      const target = row.length > 1 ? spreadLevel(xs, gap) : xs;
      const pull = (xs.reduce((s, x) => s + x, 0) / xs.length) * centre;
      row.forEach((n, i) => (n[v] = ((n[v] ?? 0) as number) + (target[i] - pull - xs[i]) * strength));
    }
  };
  force.initialize = (ns: SimNode[]) => {
    nodes = ns;
  };
  return force;
}

/**
 * Camera distance to frame the map with room for its labels: they sit centred under each concept, so they
 * stick out half a label at each side and a full label at the bottom. A covered strip at the bottom (`inset`)
 * is kept clear. `shiftY` lowers the view so the labels below are centred too.
 */
export function fitCamera({
  spanX,
  spanY,
  spanZ,
  width,
  height,
  label,
  fovDeg,
  inset = 0,
  margin = 16,
  maxScale = 1.8,
}: {
  spanX: number;
  spanY: number;
  spanZ: number;
  width: number;
  height: number;
  label: { w: number; h: number };
  fovDeg: number;
  inset?: number;
  margin?: number;
  maxScale?: number;
}): { dist: number; scale: number; shiftY: number } {
  const t = Math.tan((fovDeg * Math.PI) / 360);
  const covered = Math.min(inset, height * 0.4);
  const sx = (width - 2 * margin - label.w) / Math.max(spanX, 1);
  const sy = (height - covered - 2 * margin - label.h - 8) / Math.max(spanY, 1);
  const scale = Math.max(0.02, Math.min(sx, sy, maxScale));
  return { dist: height / (2 * t * scale) + spanZ / 2, scale, shiftY: (label.h / 2 + covered / 2) / scale };
}
