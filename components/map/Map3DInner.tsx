"use client";

import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import ForceGraph3D, { type ForceGraphMethods, type NodeObject } from "react-force-graph-3d";
import * as THREE from "three";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { CSS2DRenderer, type CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { attachLabel, makeLabel } from "./labels";
import type { Mastery, MapLink, MapNode } from "@/lib/graph/types";
import { MASTERY_COLOR } from "@/lib/mastery";
import { chainOf } from "@/lib/graph/chain";
import { chooseLayout, fitCamera, labelBox, levelSpreadForce, levelsOf } from "@/lib/graph/layout";

export type Map3DHandle = { flyTo(id: string): void; pulse(id: string): void; fit(): void };

export type Map3DProps = {
  nodes: MapNode[];
  links: MapLink[];
  mastery: Record<string, Mastery>;
  selectedId?: string | null;
  /** Concepts to emphasise (e.g. a recovery path); everything else is dimmed. */
  highlight?: string[] | null;
  onSelect?: (id: string) => void;
  handleRef?: Ref<Map3DHandle>;
  height?: number;
  /** Slowly turn the map until someone touches it (hero and dashboard). */
  autoRotate?: boolean;
  /** Pixels at the bottom of the frame covered by something else (a card): the map frames itself above them. */
  insetBottom?: number;
};

type GNode = MapNode & NodeObject;
type GLink = { source: string | GNode; target: string | GNode; strength: number };
type Visual = { group: THREE.Group; sphere: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>; label: CSS2DObject; ring: THREE.Sprite };
/** What decides how each concept looks right now. */
type Look = { mastery: Record<string, Mastery>; selectedId: string | null; hi: Set<string> | null; hovered: string | null };

/** Colours, dims and sizes one concept for the current mastery, selection, path and hover. */
function paint(id: string, v: Visual, { mastery, selectedId, hi, hovered }: Look) {
  const color = new THREE.Color(MASTERY_COLOR[mastery[id] ?? "untested"]);
  // The concept someone picked always stands out, even off the highlighted path.
  const dim = hi !== null && !hi.has(id) && id !== selectedId;
  v.sphere.material.color.copy(color).multiplyScalar(0.35);
  v.sphere.material.emissive.copy(color);
  v.sphere.material.emissiveIntensity = dim ? 0.12 : id === selectedId ? 1.6 : 0.75;
  v.sphere.material.opacity = dim ? 0.35 : 1;
  v.label.element.dataset.state = dim ? "dim" : id === selectedId || id === hovered ? "active" : "";
  v.group.scale.setScalar(id === selectedId ? 1.35 : id === hovered ? 1.22 : 1);
  // Gaps carry a quiet ring so they read even when colours are hard to tell apart.
  const ringMat = v.ring.material as THREE.SpriteMaterial;
  ringMat.color.set(MASTERY_COLOR.gap);
  ringMat.opacity = mastery[id] === "gap" ? (dim ? 0.15 : 0.55) : 0;
  v.ring.scale.setScalar(17);
}

let ringTexture: THREE.CanvasTexture | null = null;
/** A soft ring drawn once and shared: marks gaps, and ripples out when a concept turns green. */
function ringSprite(): THREE.Sprite {
  if (!ringTexture) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(64, 64, 52, 0, Math.PI * 2);
    ctx.stroke();
    ringTexture = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTexture, transparent: true, depthWrite: false, opacity: 0 }));
  s.scale.setScalar(17);
  return s;
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
}

/**
 * Each concept's fixed depth: a small, steady offset from one plane facing the camera. Pinned from the very
 * first layout step, the concepts then spread across the frame instead of hiding behind each other, so near
 * and far ones look the same size, and there's still depth when the map is turned.
 */
function depthOf(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return (Math.abs(h) % 29) - 14;
}

/** Camera moves are decoration: never let one break the page. */
function safely(fn: () => void) {
  try {
    fn();
  } catch (e) {
    console.warn("Map camera move failed", e);
  }
}

export default function Map3DInner({ nodes, links, mastery, selectedId, highlight, onSelect, handleRef, height = 560, autoRotate = false, insetBottom = 0 }: Map3DProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const prevMastery = useRef<Record<string, Mastery>>(mastery);
  const fg = useRef<ForceGraphMethods<GNode, GLink> | undefined>(undefined);
  const wrap = useRef<HTMLDivElement>(null);
  const visuals = useRef(new Map<string, Visual>());
  const look = useRef<Look>({ mastery, selectedId: selectedId ?? null, hi: null, hovered: null });
  // Labels are drawn by their own HTML layer over the canvas.
  const [labelLayer] = useState(() => new CSS2DRenderer());
  const extraRenderers = useMemo(() => [labelLayer], [labelLayer]);
  // Measured before the graph is drawn: a guessed width would lay it out twice and fit the camera mid-change.
  const [width, setWidth] = useState<number | null>(null);
  const ready = width !== null;
  // Which way the levels run and how far apart concepts sit, planned around the room their labels need:
  // a crowded map runs in rows so each level's labels sit side by side; a sparse one fills a wide frame.
  const fontPx = (width ?? 0) >= 820 ? 14 : (width ?? 0) >= 640 ? 13 : 12; // matches the .map-label container sizes
  const label = useMemo(() => labelBox(nodes.map((n) => n.name), fontPx), [nodes, fontPx]);
  const shape = useMemo(() => levelsOf(nodes, links), [nodes, links]);
  const layout = useMemo(() => chooseLayout({ ...shape, width: width ?? 800, height, label }), [shape, width, height, label]);
  const across = layout.mode === "lr";
  // The "where are the foundations" note sits in the frame's bottom-left corner; the fit keeps that strip clear.
  const hintRoom = autoRotate ? 0 : 22;

  // Stable graph data: rebuilt only when the map itself (or its orientation) changes, so colours update in place.
  // Fresh nodes on a change of orientation, so no position pinned for the old one is left behind.
  const data = useMemo(
    () => ({ nodes: nodes.map((n) => ({ ...n, fz: depthOf(n.id) })) as GNode[], links: links.map((l) => ({ ...l })) as GLink[] }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nodes, links, across],
  );

  // Size to the container.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Bloom once, and pause rendering while the map is off-screen.
  useEffect(() => {
    const g = fg.current;
    if (!g || !ready) return;
    const composer = g.postProcessingComposer();
    if (!composer.passes.some((p) => p instanceof UnrealBloomPass)) {
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(width ?? 800, height), 0.7, 0.45, 0.62));
      // OutputPass last: tone mapping + sRGB conversion once, so the background keeps its true colour.
      composer.addPass(new OutputPass());
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? g.resumeAnimation() : g.pauseAnimation()));
    if (wrap.current) io.observe(wrap.current);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // Keep concepts on the same level a label's room apart (rows: a label's width; columns: a label's height).
  // A crowded map is held apart by that spacing, so its levels are also pulled to the middle and the push
  // between concepts is softer and short-range: the strong, map-wide push spread it far wider than the frame,
  // which shrank everything until the labels collided again.
  useEffect(() => {
    const g = fg.current;
    if (!g || !ready) return;
    const force = levelSpreadForce(across ? "y" : "x", across ? "x" : "y", layout.spread, 0.5, layout.crowded ? 0.06 : 0);
    g.d3Force("levels", force as unknown as Parameters<typeof g.d3Force>[1]);
    const charge = g.d3Force("charge") as unknown as { strength?: (v: number) => void; distanceMax?: (v: number) => void } | undefined;
    charge?.strength?.(layout.crowded ? -90 : -260);
    charge?.distanceMax?.(layout.crowded ? layout.levelGap * 2 : Infinity);
    g.d3ReheatSimulation();
  }, [ready, across, layout.spread, layout.crowded, layout.levelGap, data]);

  // Hovering a concept lights up its whole chain: what it builds on and what builds on it.
  const shown = useMemo(() => (hovered ? chainOf({ nodes, links }, hovered) : highlight?.length ? highlight : null), [hovered, highlight, nodes, links]);

  // Labels that would overlap give way to more important ones, so every label on screen can be read.
  // Order: the selected or hovered concept, the highlighted path, gaps, shaky concepts, then the best connected.
  const labelPriority = useRef<(id: string) => number>(() => 0);
  useEffect(() => {
    const degree = new Map<string, number>();
    for (const l of links) for (const id of [l.source, l.target]) degree.set(id, (degree.get(id) ?? 0) + 1);
    const onPath = new Set(shown ?? []);
    labelPriority.current = (id) =>
      id === selectedId || id === hovered ? -1000 : (onPath.has(id) ? 0 : mastery[id] === "gap" ? 100 : mastery[id] === "amber" ? 200 : 300) - (degree.get(id) ?? 0);
  }, [links, shown, mastery, selectedId, hovered]);
  useEffect(() => {
    const g = fg.current;
    if (!g || !ready || !width) return;
    const v = new THREE.Vector3();
    const sizes = new Map<string, { w: number; h: number }>();
    // Frame the map as soon as it is laid out, and again whenever its outline changes while it settles, until
    // someone moves it. (The library's "layout finished" event doesn't fire reliably, and timers miss slow devices.)
    let framed: string | null = null;
    // A new frame size (a window resize, the side panel opening) re-frames the map, even after it was moved:
    // keeping the old view in a different frame is what leaves a map off-centre with its edges cut off.
    const size = `${width}x${height}`;
    if (lastSize.current && lastSize.current !== size) touched.current = false;
    lastSize.current = size;
    const frame = () => {
      if (touched.current) return;
      const ns = data.nodes.filter((n) => n.x !== undefined);
      if (!ns.length) return;
      const xs = ns.map((n) => n.x ?? 0), ys = ns.map((n) => n.y ?? 0);
      const edges = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const step = Math.max(edges[1] - edges[0], edges[3] - edges[2], 1) * 0.06;
      const key = edges.map((e) => Math.round(e / step)).join(",");
      if (key === framed) return;
      fitView(framed === null ? 0 : 500);
      framed = key;
    };
    const declutter = () => {
      const cam = g.camera();
      const rank = labelPriority.current;
      const placed: number[][] = [];
      const items = [...visuals.current].sort((a, b) => rank(a[0]) - rank(b[0]));
      for (const [id, vis] of items) {
        const el = vis.label.element;
        const active = rank(id) < -100;
        v.setFromMatrixPosition(vis.label.matrixWorld).project(cam);
        if (v.z < -1 || v.z > 1) continue;
        let s = sizes.get(id);
        if (!s || active) {
          s = { w: el.offsetWidth, h: el.offsetHeight };
          if (s.w) sizes.set(id, s);
        }
        const x = ((v.x + 1) / 2) * width, y = ((1 - v.y) / 2) * height;
        const box = [x - s.w / 2, y, x + s.w / 2, y + s.h];
        // A little give, so labels don't flicker while the map settles: a hidden label needs clear room to come
        // back, and a shown one stays until it is clearly overlapped.
        const pad = el.dataset.clash === "1" ? 4 : -2;
        const test = [box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad];
        const clash = !active && placed.some((p) => test[0] < p[2] && test[2] > p[0] && test[1] < p[3] && test[3] > p[1]);
        if (!clash) placed.push(box);
        if ((el.dataset.clash === "1") !== clash) el.dataset.clash = clash ? "1" : "";
      }
    };
    const timer = setInterval(() => {
      frame();
      declutter();
    }, 200);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, width, height, data]);

  // Recolour / dim in place when mastery, selection, highlight or hover change.
  useEffect(() => {
    look.current = { mastery, selectedId: selectedId ?? null, hi: shown?.length ? new Set(shown) : null, hovered };
    for (const [id, v] of visuals.current) paint(id, v, look.current);
    // A concept that has just turned green ripples once.
    if (!reducedMotion()) {
      for (const [id, v] of visuals.current) {
        if (mastery[id] === "green" && prevMastery.current[id] !== "green") ripple(v);
      }
    }
    prevMastery.current = mastery;
  }, [mastery, selectedId, shown, hovered]);

  // Idle turntable: rotate slowly; pause while the pointer is over the map so a concept stays put to click;
  // stop for good after the first press, handing control to the person.
  const spin = useRef<{ autoRotate: boolean; autoRotateSpeed: number } | null>(null);
  const touched = useRef(false);
  const lastSize = useRef<string | null>(null);
  useEffect(() => {
    const g = fg.current;
    // Runs once the graph exists: it is only drawn after the frame has been measured.
    if (!g || !ready || !autoRotate || reducedMotion()) return;
    const controls = g.controls() as unknown as { autoRotate: boolean; autoRotateSpeed: number; getAzimuthalAngle(): number };
    const speed = 0.7;
    controls.autoRotate = true;
    controls.autoRotateSpeed = speed;
    spin.current = controls;
    // Sway to and fro instead of turning all the way round: the map faces the camera, and seen edge-on its
    // labels would pile up on each other.
    let raf = requestAnimationFrame(function sway() {
      const az = controls.getAzimuthalAngle();
      if (az > 0.45) controls.autoRotateSpeed = -speed;
      else if (az < -0.45) controls.autoRotateSpeed = speed;
      raf = requestAnimationFrame(sway);
    });
    return () => cancelAnimationFrame(raf);
  }, [autoRotate, ready]);
  const pauseSpin = () => spin.current && (spin.current.autoRotate = false);
  const resumeSpin = () => spin.current && !touched.current && (spin.current.autoRotate = true);

  function ripple(v: Visual) {
    const t0 = performance.now();
    const mat = v.ring.material as THREE.SpriteMaterial;
    mat.color.set(MASTERY_COLOR.green);
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 1100);
      const ease = 1 - Math.pow(1 - k, 3);
      v.ring.scale.setScalar(17 + ease * 34);
      mat.opacity = 0.9 * (1 - k);
      v.sphere.scale.setScalar(1 + 0.45 * Math.sin(Math.min(1, k * 1.6) * Math.PI));
      if (k < 1) requestAnimationFrame(step);
      else v.sphere.scale.setScalar(1);
    };
    requestAnimationFrame(step);
  }

  /**
   * Frame the whole map with room for its labels. The library's own fit sizes the longest side against the
   * shortest one (a tall map ends up tiny in a phone frame) and ignores the labels (names at the edges get cut
   * off); this fits width and height separately, in pixels, with each label's real size.
   */
  function fitView(ms: number) {
    safely(() => {
      const g = fg.current;
      const ns = data.nodes.filter((n) => n.x !== undefined);
      if (!g || !ns.length) return;
      const xs = ns.map((n) => n.x ?? 0), ys = ns.map((n) => n.y ?? 0), zs = ns.map((n) => n.z ?? 0);
      const mid = (a: number[]) => (Math.min(...a) + Math.max(...a)) / 2;
      const c = { x: mid(xs), y: mid(ys), z: mid(zs) };
      // A swaying map (about ±26°) shows its depth sideways, and brings its ends closer to the camera.
      const spanX = autoRotate ? 2 * Math.max(...ns.map((n) => Math.hypot((n.x ?? 0) - c.x, (n.z ?? 0) - c.z))) : Math.max(...xs) - Math.min(...xs);
      const spanZ = autoRotate ? spanX / 2 : Math.max(...zs) - Math.min(...zs);
      // The largest label actually on the map (hidden ones still have a size), or the planned size before they render.
      let lw = 0, lh = 0;
      for (const vis of visuals.current.values()) {
        lw = Math.max(lw, vis.label.element.offsetWidth);
        lh = Math.max(lh, vis.label.element.offsetHeight);
      }
      const cam = g.camera() as THREE.PerspectiveCamera;
      const f = fitCamera({
        spanX,
        spanY: Math.max(...ys) - Math.min(...ys),
        spanZ,
        width: width ?? 800,
        height,
        label: lw && lh ? { w: lw, h: lh } : label,
        fovDeg: cam.fov,
        inset: insetBottom + hintRoom,
      });
      const aim = { x: c.x, y: c.y - f.shiftY, z: c.z };
      g.cameraPosition({ x: aim.x, y: aim.y, z: aim.z + f.dist }, aim, reducedMotion() ? 0 : ms);
    });
  }

  function flyTo(id: string) {
    const n = data.nodes.find((x) => x.id === id);
    if (!n || n.x === undefined || !fg.current) return;
    touched.current = true; // a deliberate move: stop re-framing the whole map over it
    const at = { x: n.x ?? 0, y: n.y ?? 0, z: n.z ?? 0 };
    // Close enough to read, with room for the concepts on either side (a narrow frame needs to stand further back).
    const t = Math.tan(((fg.current.camera() as THREE.PerspectiveCamera).fov * Math.PI) / 360);
    const dist = Math.max(150, 62 / (t * ((width ?? 800) / height)));
    // Head-on and a little above, like the whole-map view: the map lies across the screen, so from the side
    // it would collapse into a line.
    safely(() => fg.current?.cameraPosition({ x: at.x, y: at.y + 24, z: at.z + dist }, at, reducedMotion() ? 0 : 700));
  }

  useImperativeHandle(handleRef, () => ({
    flyTo,
    pulse(id) {
      const v = visuals.current.get(id);
      if (!v) return;
      const t0 = performance.now();
      const base = v.group.scale.x;
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 900);
        v.group.scale.setScalar(base * (1 + 0.6 * Math.sin(k * Math.PI)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    fit() {
      fitView(800);
    },
  }));

  // Each concept is built once and then repainted in place. (A new function here on every render would make
  // the library rebuild every concept on every hover.)
  const nodeObject = useCallback((n: GNode) => {
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.4, transparent: true, wireframe: !n.fromNotes });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(n.fromNotes ? 5 : 4.2, 24, 16), mat);
    const ring = ringSprite();
    // A larger invisible sphere makes small concepts easy to hover and tap.
    const hit = new THREE.Mesh(new THREE.SphereGeometry(10, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    const group = new THREE.Group();
    group.add(hit, ring, sphere);
    const v: Visual = { group, sphere, label: makeLabel(n.name), ring };
    attachLabel(group, v.label, () => visuals.current.get(n.id) === v && visuals.current.delete(n.id));
    visuals.current.set(n.id, v);
    paint(n.id, v, look.current);
    return group;
  }, []);

  const hiSet = shown?.length ? new Set(shown) : null;
  const endId = (e: string | GNode) => (typeof e === "string" ? e : e.id);
  const onPath = (l: GLink) => Boolean(hiSet && hiSet.has(endId(l.source)) && hiSet.has(endId(l.target)));

  return (
    <div
      ref={wrap}
      className="@container relative w-full overflow-hidden rounded-[var(--radius)] bg-night cursor-grab active:cursor-grabbing"
      style={{ height }}
      onPointerEnter={pauseSpin}
      onPointerLeave={resumeSpin}
      onPointerDown={() => {
        touched.current = true;
        pauseSpin();
      }}
    >
      {ready && <ForceGraph3D<GNode, GLink>
        ref={fg}
        graphData={data}
        width={width}
        height={height}
        // The graph library skips colour management for the background, so pass the linear value of #1d1820.
        backgroundColor="#030204"
        showNavInfo={false}
        extraRenderers={extraRenderers}
        dagMode={across ? "lr" : "bu"}
        dagLevelDistance={layout.levelGap}
        warmupTicks={60}
        cooldownTicks={90}
        onEngineStop={() => !touched.current && fitView(500)}
        enableNodeDrag={false}
        nodeLabel={(n) => `<b>${n.name}</b><br/><span style="opacity:.8">${n.summary.replace(/</g, "&lt;")}</span>`}
        nodeThreeObject={nodeObject}
        linkColor={(l) => (onPath(l) ? "#6fe3b4" : "rgba(217,204,189,0.35)")}
        linkWidth={(l) => (onPath(l) ? 1.6 : 0.4 + l.strength * 0.6)}
        linkOpacity={0.6}
        linkDirectionalParticles={(l) => (onPath(l) ? 4 : l.strength > 0.6 ? 1 : 0)}
        linkDirectionalParticleSpeed={0.006}
        linkDirectionalParticleWidth={(l) => (onPath(l) ? 2.4 : 1.2)}
        linkDirectionalParticleColor={(l) => (onPath(l) ? "#6fe3b4" : "#d9ccbd")}
        controlType="orbit"
        onNodeHover={(n) => {
          setHovered(n ? n.id : null);
          if (wrap.current) wrap.current.style.cursor = n ? "pointer" : "grab";
        }}
        onNodeClick={(n) => {
          if (onSelect) onSelect(n.id);
          else flyTo(n.id);
        }}
      />}
      {ready && hintRoom > 0 && (
        <p className="pointer-events-none absolute left-3 bottom-1.5 text-xs font-semibold text-[#b9ab9e]">
          {across ? "← Foundations on the left" : "↓ Foundations at the bottom"}
        </p>
      )}
    </div>
  );
}
