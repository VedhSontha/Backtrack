"use client";

import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, useSyncExternalStore, type Ref } from "react";
import ForceGraph3D, { type ForceGraphMethods, type NodeObject } from "react-force-graph-3d";
import * as THREE from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { attachLabel, makeLabel } from "./labels";
import type { Mastery, MapLink, MapNode } from "@/lib/graph/types";
import { prerequisiteChain } from "@/lib/graph/chain";
import { depths } from "@/lib/graph/dag";
import { unlocks } from "@/lib/graph/unlock";
import { growth, halo, paint, reducedMotion, watchMotion, type Visual } from "./effects";
import { chooseLayout, fitCamera, labelBox, levelSpreadForce, levelsOf, placeLabel } from "@/lib/graph/layout";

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
  /** Primary drag in the full map. Previews keep their orbit controls. */
  dragMode?: "pan" | "rotate";
  /** The diagnostic follows each real question, even if WebGL loads after the first question. */
  follow?: string | null;
  height?: number;
  /** Slowly turn the map until someone touches it (hero and dashboard). */
  autoRotate?: boolean;
  /** Pixels at the bottom of the frame covered by something else (a card): the map frames itself above them. */
  insetBottom?: number;
};

type GNode = MapNode & NodeObject & { delay: number; weight: number };
type GLink = { source: string | GNode; target: string | GNode; strength: number; ink: THREE.MeshBasicMaterial };
const endId = (e: string | GNode) => typeof e === "string" ? e : e.id;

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

export default function Map3DInner({ nodes, links, mastery, selectedId, highlight, onSelect, handleRef, dragMode, follow, height = 560, autoRotate = false, insetBottom = 0 }: Map3DProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const prevMastery = useRef<Record<string, Mastery>>(mastery);
  const fg = useRef<ForceGraphMethods<GNode, GLink> | undefined>(undefined);
  const wrap = useRef<HTMLDivElement>(null);
  const visuals = useRef(new Map<string, Visual>());
  const reduce = useSyncExternalStore(watchMotion, reducedMotion, () => true);
  const birth = useRef<number | null>(null);
  const levels = useMemo(() => depths({ nodes, links }), [nodes, links]);
  const degree = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of links) for (const id of [l.source, l.target]) counts.set(id, (counts.get(id) ?? 0) + 1);
    return counts;
  }, [links]);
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
  const hintRoom = autoRotate || follow ? 0 : 22;

  // Stable graph data: rebuilt only when the map itself (or its orientation) changes, so colours update in place.
  // Fresh nodes on a change of orientation, so no position pinned for the old one is left behind.
  const data = useMemo(
    () => ({
      nodes: nodes.map((n) => ({
        ...n,
        delay: levels[n.id] * Math.min(135, 810 / Math.max(1, shape.levels - 1)),
        weight: layout.crowded ? 1.22 + Math.min(0.48, (degree.get(n.id) ?? 0) * 0.08) : 1,
        fz: depthOf(n.id),
      })) as GNode[],
      links: links.map((l) => ({ ...l, ink: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 }) })) as GLink[],
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nodes, links, across, levels, shape.levels, layout.crowded, degree],
  );

  useEffect(() => () => data.links.forEach((l) => l.ink.dispose()), [data]);

  // Size to the container.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(1, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Bloom once, and pause rendering while the map is off-screen.
  useEffect(() => {
    const g = fg.current;
    if (!g || !ready) return;
    const key = new THREE.DirectionalLight(0xfff2db, 2.35);
    key.position.set(-3, 5, 4);
    const rim = new THREE.DirectionalLight(0x99ffdf, 2.15);
    rim.position.set(4, 1, -2);
    g.lights([new THREE.HemisphereLight(0xfffaff, 0x6e5084, 0.85), key, rim]);
    const composer = g.postProcessingComposer();
    if (!composer.passes.some((p) => p instanceof UnrealBloomPass)) {
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(width ?? 800, height), 0.38, 0.38, 0.82));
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

  // Trace only the earlier concepts needed to understand this one.
  const shown = useMemo(() => (hovered ? prerequisiteChain({ nodes, links }, hovered) : highlight?.length ? highlight : null), [hovered, highlight, nodes, links]);

  // Labels that would overlap give way to more important ones, so every label on screen can be read.
  // Order: the selected or hovered concept, the highlighted path, gaps, shaky concepts, then the best connected.
  const labelPriority = useRef<(id: string) => number>(() => 0);
  useEffect(() => {
    const onPath = new Set(shown ?? []);
    labelPriority.current = (id) =>
      id === hovered ? -2000 : id === selectedId ? -1000 : (onPath.has(id) ? 0 : mastery[id] === "gap" ? 100 : mastery[id] === "amber" ? 200 : 300) - (degree.get(id) ?? 0);
  }, [degree, shown, mastery, selectedId, hovered]);
  useEffect(() => {
    const g = fg.current;
    if (!g || !ready || !width) return;
    const v = new THREE.Vector3();
    const sizes = new WeakMap<HTMLElement, { w: number; h: number; active: boolean }>();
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
      for (const [, vis] of items) {
        const el = vis.label.element;
        const active = el.dataset.state === "active";
        v.setFromMatrixPosition(vis.label.matrixWorld).project(cam);
        let s = sizes.get(el);
        if (!s || s.active !== active) {
          s = { w: el.offsetWidth, h: el.offsetHeight, active };
          if (s.w) sizes.set(el, s);
        }
        const x = ((v.x + 1) / 2) * width, y = ((1 - v.y) / 2) * height;
        const pos = v.z >= -1 && v.z <= 1 && placeLabel(x, y, s.w, s.h, width, height, hintRoom + insetBottom);
        if (!pos) {
          if (!el.hasAttribute("data-out")) el.setAttribute("data-out", "");
          continue;
        }
        if (el.hasAttribute("data-out")) el.removeAttribute("data-out");
        const { box, dx, dy } = pos;
        const shift = dx || dy ? `${dx}px ${dy}px` : "";
        if (el.style.translate !== shift) el.style.translate = shift;
        // A little give, so labels don't flicker while the map settles: a hidden label needs clear room to come
        // back, and a shown one stays until it is clearly overlapped.
        const pad = el.dataset.clash === "1" ? 4 : -2;
        const test = [box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad];
        const clash = placed.some((p) => test[0] < p[2] && test[2] > p[0] && test[1] < p[3] && test[3] > p[1]);
        if (!clash) placed.push(box);
        if ((el.dataset.clash === "1") !== clash) el.dataset.clash = clash ? "1" : "";
      }
    };
    const timer = setInterval(() => {
      frame();
      declutter();
    }, 200);
    const controls = g.controls() as OrbitControls;
    let scheduled = 0;
    const redraw = () => {
      if (!scheduled) scheduled = requestAnimationFrame(() => {
        scheduled = 0;
        declutter();
      });
    };
    controls.addEventListener("change", redraw);
    return () => {
      cancelAnimationFrame(scheduled);
      controls.removeEventListener("change", redraw);
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, width, height, data]);

  const hiSet = useMemo(() => shown?.length ? new Set(shown) : null, [shown]);
  const onPath = useCallback((l: GLink) => Boolean(hiSet?.has(endId(l.source)) && hiSet.has(endId(l.target))), [hiSet]);

  // Animate only while something is changing. A new hover continues from the current material values.
  const animateUntil = useRef(0);
  useEffect(() => {
    if (!ready) return;
    const now = performance.now();
    const before = prevMastery.current;
    prevMastery.current = mastery;
    if (!reduce) {
      for (const [id, v] of visuals.current) {
        if (mastery[id] !== "green" || before[id] === "green") continue;
        v.wave = now;
        if (before[id] !== "gap" && before[id] !== "amber") continue;
        for (const dep of unlocks({ nodes, links }, id, before)) {
          const next = visuals.current.get(dep);
          if (next) next.wave = now + Math.min(720, 155 * (levels[dep] - levels[id]));
        }
        animateUntil.current = now + 1600;
      }
    }
    animateUntil.current = Math.max(animateUntil.current, now + (birth.current === null ? 1750 : 850));
    let raf = 0;
    let previous = now - 16;
    const update = (time: number) => {
      const mix = reduce ? 1 : 1 - Math.exp(-Math.max(1, time - previous) / 75);
      previous = time;
      for (const [id, v] of visuals.current) {
        const active = id === (hovered ?? selectedId);
        const lit = Boolean(hiSet?.has(id));
        paint(v, mastery[id] ?? "untested", active, !active && !!hiSet && !lit, lit, time, reduce);
      }
      for (const l of data.links) {
        const lit = onPath(l);
        const target = visuals.current.get(endId(l.target));
        const amount = reduce ? 1 : target ? growth(time, target.born) : 0;
        l.ink.color.set(lit ? "#80f3c5" : "#d4baca");
        l.ink.opacity = THREE.MathUtils.lerp(l.ink.opacity, amount * (lit ? 0.8 : hiSet ? 0.065 : 0.32), mix);
      }
      if ((visuals.current.size < data.nodes.length && time < now + 3000) || (!reduce && time < animateUntil.current)) raf = requestAnimationFrame(update);
    };
    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [ready, data, mastery, selectedId, hiSet, hovered, onPath, nodes, links, levels, reduce]);

  // Idle turntable: rotate slowly; pause while the pointer is over the map so a concept stays put to click;
  // stop for good after the first press, handing control to the person.
  const spin = useRef<{ autoRotate: boolean; autoRotateSpeed: number } | null>(null);
  const touched = useRef(false);
  const lastSize = useRef<string | null>(null);
  useEffect(() => {
    const g = fg.current;
    if (!g || !ready || !dragMode) return;
    // OrbitControls pans the camera and its pivot together, even after rotating or zooming.
    // Shift-drag automatically swaps PAN and ROTATE for the duration of the gesture.
    const controls = g.controls() as OrbitControls;
    const pan = dragMode === "pan";
    controls.screenSpacePanning = true;
    controls.mouseButtons.LEFT = pan ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    controls.mouseButtons.RIGHT = pan ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN;
    controls.touches.ONE = pan ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
  }, [ready, dragMode]);

  useEffect(() => {
    const g = fg.current;
    // Runs once the graph exists: it is only drawn after the frame has been measured.
    if (!g || !ready || !autoRotate || reduce) return;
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
    return () => {
      cancelAnimationFrame(raf);
      controls.autoRotate = false;
      spin.current = null;
    };
  }, [autoRotate, ready, reduce]);
  const pauseSpin = () => spin.current && (spin.current.autoRotate = false);
  const resumeSpin = () => spin.current && !touched.current && (spin.current.autoRotate = true);

  /**
   * Frame the whole map with room for its labels. The library's own fit sizes the longest side against the
   * shortest one (a tall map ends up tiny in a phone frame) and ignores the labels (names at the edges get cut
   * off); this fits width and height separately, in pixels, with each label's real size.
   */
  function fitView(ms: number, route?: string[]) {
    safely(() => {
      const g = fg.current;
      const ns = data.nodes.filter((n) => n.x !== undefined && (!route || route.includes(n.id)));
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
        label: route ? { w: Math.max(label.w, 135), h: 50 } : lw && lh ? { w: Math.min(lw, label.w), h: lh } : label,
        maxScale: route ? 2.75 : 1.8,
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
    const dist = Math.max(follow ? 200 : 150, 62 / (t * ((width ?? 800) / height)));
    // Head-on and a little above, like the whole-map view: the map lies across the screen, so from the side
    // it would collapse into a line.
    safely(() => fg.current?.cameraPosition({ x: at.x, y: at.y + 24, z: at.z + dist }, at, reducedMotion() ? 0 : 700));
  }

  useEffect(() => {
    if (!ready || !follow) return;
    let raf = requestAnimationFrame(function focus() {
      if (!visuals.current.has(follow) || data.nodes.find((n) => n.id === follow)?.x === undefined) {
        raf = requestAnimationFrame(focus);
      } else if (highlight && highlight.length > 1) {
        touched.current = true;
        fitView(700, highlight);
      } else flyTo(follow);
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, follow, data, width, height]);

  useImperativeHandle(handleRef, () => ({
    flyTo,
    pulse(id) {
      const v = visuals.current.get(id);
      if (v && !reducedMotion()) v.pulse = performance.now();
    },
    fit() {
      fitView(800);
    },
  }));

  // Each concept is built once and then repainted in place. (A new function here on every render would make
  // the library rebuild every concept on every hover.)
  const nodeObject = useCallback((n: GNode) => {
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.32, opacity: 0, transparent: true, wireframe: !n.fromNotes });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(n.fromNotes ? 5 : 4.2, 24, 16), mat);
    const ring = halo("ring");
    const glow = halo("glow");
    // A larger invisible sphere makes small concepts easy to hover and tap.
    const hit = new THREE.Mesh(new THREE.SphereGeometry(10, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    const group = new THREE.Group();
    group.add(hit, glow, ring, sphere);
    birth.current ??= performance.now();
    const v: Visual = { group, sphere, label: makeLabel(n.name), ring, glow, weight: n.weight, born: birth.current + n.delay };
    v.label.element.dataset.wait = "1";
    v.label.element.setAttribute("data-out", "");
    attachLabel(group, v.label, () => visuals.current.get(n.id) === v && visuals.current.delete(n.id));
    visuals.current.set(n.id, v);
    group.scale.setScalar(0.001);
    return group;
  }, []);

  const linkMaterial = useCallback((l: GLink) => l.ink, []);

  return (
    <div
      ref={wrap}
      className="@container relative w-full overflow-hidden rounded-[var(--radius)] bg-night cursor-grab active:cursor-grabbing"
      style={{ height }}
      onPointerEnter={pauseSpin}
      onPointerLeave={resumeSpin}
      onWheelCapture={() => {
        if (dragMode) touched.current = true;
      }}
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
        nodeLabel={() => ""}
        nodeThreeObject={nodeObject}
        linkMaterial={linkMaterial}
        linkWidth={(l) => onPath(l) ? 1.6 : 0.8 + l.strength * 0.6}
        linkDirectionalParticles={(l) => !reduce && onPath(l) ? 3 : 0}
        linkDirectionalParticleSpeed={follow ? -0.006 : 0.006}
        linkDirectionalParticleWidth={follow ? 2.7 : 4}
        linkDirectionalParticleColor={() => "#e2fff3"}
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
