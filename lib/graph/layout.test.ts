import { describe, expect, it } from "vitest";
import { demoGraph } from "@/lib/demo/calculus";
import { chooseLayout, fitCamera, labelBox, levelSpreadForce, levelsOf, spreadLevel, startsAsList } from "./layout";

const link = (source: string, target: string) => ({ source, target });

describe("levelsOf", () => {
  // Breaks if a concept's level isn't the longest chain of prerequisites under it (the map library's rule).
  it("counts levels and the widest level by the longest prerequisite chain", () => {
    const nodes = ["a", "b", "c", "d"].map((id) => ({ id }));
    const r = levelsOf(nodes, [link("a", "b"), link("b", "c"), link("d", "c")]);
    expect(r).toEqual({ levels: 3, widest: 2 });
  });

  it("reads the calculus demo as 9 levels, at most 3 concepts on one", () => {
    expect(levelsOf(demoGraph.nodes, demoGraph.links)).toEqual({ levels: 9, widest: 3 });
  });
});

describe("labelBox", () => {
  // Breaks if long names are measured as one line, so the map plans too little room for them.
  it("wraps long names onto two lines no wider than the label limit", () => {
    const long = labelBox(["Memory-Mapped vs Isolated I/O", "ARM Cortex-M3 Architecture", "System Buses"], 13);
    expect(long.lines).toBe(2);
    expect(long.w).toBeLessThanOrEqual(13 * 9.5 + 8);
    const short = labelBox(["Slope", "Limits", "Fractions"], 13);
    expect(short.lines).toBe(1);
    expect(short.w).toBeLessThan(long.w);
  });
});

describe("chooseLayout", () => {
  const long = labelBox(["Memory-Mapped vs Isolated I/O", "ARM Cortex-M3 Architecture"], 13);
  const short = labelBox(demoGraph.nodes.map((n) => n.name), 13);

  it("uses spare vertical space on tall screens and in widescreen fullscreen", () => {
    const plan = (width: number, height: number) => chooseLayout({ levels: 9, widest: 5, width, height, label: long });
    expect(plan(360, 680).levelGap).toBeGreaterThan(plan(780, 560).levelGap);
    expect(plan(1520, 780).spread).toBeGreaterThan(plan(1520, 340).spread);
  });

  // Breaks if a deep, crowded map is laid out as side-by-side columns its labels can't fit in (the user's mess).
  it("puts a crowded map's levels in rows, so each level's labels sit side by side", () => {
    expect(chooseLayout({ levels: 9, widest: 5, width: 641, height: 560, label: long }).mode).toBe("bu");
    expect(chooseLayout({ levels: 9, widest: 5, width: 820, height: 560, label: long }).mode).toBe("bu");
  });

  // Breaks if a crowded map isn't flagged, so the map keeps the strong sideways push that spreads it too wide.
  it("flags crowded maps (4 or more concepts on a level) and only those", () => {
    expect(chooseLayout({ levels: 9, widest: 5, width: 641, height: 560, label: long }).crowded).toBe(true);
    expect(chooseLayout({ levels: 9, widest: 3, width: 698, height: 560, label: short }).crowded).toBe(false);
  });

  it("still lays a crowded map across when the frame is wide enough for every level", () => {
    expect(chooseLayout({ levels: 3, widest: 5, width: 900, height: 500, label: long }).mode).toBe("lr");
  });

  // Breaks if the landing page's demo map changes shape on a wide screen, or stands as a column on a phone.
  it("keeps a sparse map across a landscape frame and in rows on a portrait one", () => {
    expect(chooseLayout({ levels: 9, widest: 3, width: 698, height: 560, label: short }).mode).toBe("lr");
    expect(chooseLayout({ levels: 9, widest: 3, width: 340, height: 560, label: short }).mode).toBe("bu");
  });

  // Breaks if the landing page's demo map loses the spacing it was tuned with (wider gaps flatten it into a thin band).
  it("keeps a sparse map's tuned spacing: 46 across, 40 in rows, no extra spreading", () => {
    expect(chooseLayout({ levels: 9, widest: 3, width: 861, height: 560, label: short })).toMatchObject({ mode: "lr", levelGap: 46, spread: 0 });
    expect(chooseLayout({ levels: 9, widest: 3, width: 340, height: 560, label: short })).toMatchObject({ mode: "bu", levelGap: 40, spread: 0 });
  });

  // Breaks if concepts on one level are allowed closer than their labels are wide (or rows closer than labels are tall).
  it("never spaces concepts closer than their labels need", () => {
    const rows = chooseLayout({ levels: 9, widest: 5, width: 641, height: 560, label: long });
    expect(rows.spread).toBeGreaterThanOrEqual(long.w);
    expect(rows.levelGap).toBeGreaterThanOrEqual(long.h + 12);
    const across = chooseLayout({ levels: 3, widest: 5, width: 900, height: 500, label: long });
    expect(across.spread).toBeGreaterThanOrEqual(long.h + 12);
    expect(across.levelGap).toBeGreaterThanOrEqual(long.w);
  });
});

describe("startsAsList", () => {
  // Breaks if a big map opens as an unreadable 3D tangle on a phone, or a desktop loses the 3D view.
  it("opens a crowded map as a list on a narrow screen, and 3D everywhere else", () => {
    expect(startsAsList({ crowded: true, narrow: true })).toBe(true);
    expect(startsAsList({ crowded: true, narrow: false })).toBe(false);
    expect(startsAsList({ crowded: false, narrow: true })).toBe(false);
  });
});

describe("spreadLevel", () => {
  // Breaks if two concepts on one level can still sit on top of each other.
  it("pushes neighbours apart to at least the gap, keeping their order and centre", () => {
    const xs = [0, 10, 12, 50];
    const out = spreadLevel(xs, 40);
    const sorted = [...out].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i] - sorted[i - 1]).toBeGreaterThanOrEqual(40 - 1e-9);
    expect(out.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]).map((p) => p[1])).toEqual([0, 1, 2, 3]);
    const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
    expect(mean(out)).toBeCloseTo(mean(xs), 9);
  });

  it("leaves a level that already has room untouched", () => {
    expect(spreadLevel([-100, 0, 100], 40)).toEqual([-100, 0, 100]);
  });
});

describe("levelSpreadForce", () => {
  // Breaks if the force moves concepts between levels, or doesn't separate concepts on the same level.
  it("separates crowded concepts on the free axis without touching the level axis", () => {
    const nodes = [
      { fy: 0, x: 0, y: 0, vx: 0, vy: 0 },
      { fy: 0, x: 1, y: 0, vx: 0, vy: 0 },
      { fy: 60, x: 0.5, y: 60, vx: 0, vy: 0 },
    ];
    const force = levelSpreadForce("x", "y", 80);
    force.initialize(nodes);
    for (let i = 0; i < 40; i++) {
      force(1);
      for (const n of nodes) {
        n.x += n.vx;
        n.vx = 0;
      }
    }
    expect(Math.abs(nodes[1].x - nodes[0].x)).toBeGreaterThanOrEqual(79);
    expect(nodes[2].x).toBe(0.5);
    expect(nodes.every((n) => n.vy === 0)).toBe(true);
  });

  // Breaks if rows can drift sideways away from each other, which makes a crowded map wide and tiny on screen.
  it("can pull each level back to the middle while keeping its spacing", () => {
    const nodes = [
      { fy: 0, x: 300, vx: 0 },
      { fy: 0, x: 320, vx: 0 },
      { fy: 60, x: -250, vx: 0 },
    ];
    const force = levelSpreadForce("x", "y", 80, 0.5, 0.2);
    force.initialize(nodes);
    for (let i = 0; i < 80; i++) {
      force(1);
      for (const n of nodes) {
        n.x += n.vx;
        n.vx = 0;
      }
    }
    expect(Math.abs((nodes[0].x + nodes[1].x) / 2)).toBeLessThan(5);
    expect(Math.abs(nodes[2].x)).toBeLessThan(5);
    expect(Math.abs(nodes[1].x - nodes[0].x)).toBeGreaterThanOrEqual(79);
  });
});

describe("fitCamera", () => {
  const base = { spanX: 600, spanY: 400, spanZ: 28, width: 641, height: 560, label: { w: 120, h: 34, lines: 2 }, fovDeg: 40 };

  // Breaks if the frame leaves no room for the labels at the edges (names cut off at the sides or bottom).
  it("fits the concepts and their labels inside the frame", () => {
    const f = fitCamera(base);
    expect(f.scale * base.spanX + base.label.w).toBeLessThanOrEqual(base.width - 2 * 16 + 1e-6);
    expect(f.scale * base.spanY + base.label.h + 8).toBeLessThanOrEqual(base.height - 2 * 16 + 1e-6);
    const t = Math.tan((base.fovDeg * Math.PI) / 360);
    expect(f.dist).toBeCloseTo(base.height / (2 * t * f.scale) + base.spanZ / 2, 6);
  });

  // Breaks if the view centres on the dots alone, leaving the labels below hanging off the bottom.
  it("lowers the view by half a label, since labels hang below their concepts", () => {
    const f = fitCamera(base);
    expect(f.shiftY).toBeCloseTo(base.label.h / 2 / f.scale, 6);
  });

  it("doesn't blow a tiny map up to giant size", () => {
    expect(fitCamera({ ...base, spanX: 10, spanY: 10 }).scale).toBeLessThanOrEqual(1.8);
  });

  it("keeps a covered strip at the bottom clear", () => {
    // A tall map, so the height is what limits the fit.
    const open = fitCamera({ ...base, spanX: 300 });
    const covered = fitCamera({ ...base, spanX: 300, inset: 84 });
    expect(covered.scale).toBeLessThan(open.scale);
    expect(covered.shiftY).toBeGreaterThan(open.shiftY);
  });
});
