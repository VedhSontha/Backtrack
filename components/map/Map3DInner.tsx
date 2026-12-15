"use client";

import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import ForceGraph3D, { type ForceGraphMethods, type NodeObject } from "react-force-graph-3d";
import * as THREE from "three";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import type { Mastery, MapLink, MapNode } from "@/lib/graph/types";
import { MASTERY_COLOR } from "@/lib/mastery";
import { chainOf } from "@/lib/graph/chain";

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
};

type GNode = MapNode & NodeObject;
type GLink = { source: string | GNode; target: string | GNode; strength: number };
type Visual = { group: THREE.Group; sphere: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>; label: THREE.Sprite; ring: THREE.Sprite };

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

function makeLabel(text: string): THREE.Sprite {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const font = "700 44px 'Manrope Variable', 'Noto Sans Devanagari Variable', sans-serif";
  ctx.font = font;
  const w = Math.min(1024, Math.ceil(ctx.measureText(text).width) + 40);
  canvas.width = w;
  canvas.height = 72;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 8;
  ctx.strokeStyle = "rgba(23,11,30,0.9)";
  ctx.strokeText(text, w / 2, 36);
  ctx.fillStyle = "#efe5d3";
  ctx.fillText(text, w / 2, 36);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  sprite.scale.set(w / 6, 12, 1);
  sprite.position.set(0, -11, 0);
  return sprite;
}

/** Camera moves are decoration: never let one break the page. */
function safely(fn: () => void) {
  try {
    fn();
  } catch (e) {
    console.warn("Map camera move failed", e);
  }
}

export default function Map3DInner({ nodes, links, mastery, selectedId, highlight, onSelect, handleRef, height = 560, autoRotate = false }: Map3DProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const prevMastery = useRef<Record<string, Mastery>>(mastery);
  const fg = useRef<ForceGraphMethods<GNode, GLink> | undefined>(undefined);
  const wrap = useRef<HTMLDivElement>(null);
  const visuals = useRef(new Map<string, Visual>());
  // Measured before the graph is drawn: a guessed width would lay it out twice and fit the camera mid-change.
  const [width, setWidth] = useState<number | null>(null);
  const ready = width !== null;
  // Lay the levels along the frame's long side, so the map fills it instead of standing as a thin column.
  const across = (width ?? 0) > height * 1.15;

  // Stable graph data: rebuilt only when the map itself changes, so colours update in place.
  const data = useMemo(
    () => ({ nodes: nodes.map((n) => ({ ...n })) as GNode[], links: links.map((l) => ({ ...l })) as GLink[] }),
    [nodes, links],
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
    g.d3Force("charge")?.strength?.(-260);
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? g.resumeAnimation() : g.pauseAnimation()));
    if (wrap.current) io.observe(wrap.current);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // Frame the map once it is laid out (most of the layout runs before the first frame), then again once it
  // settles. The library's own "layout finished" event does not fire reliably, so this does not rely on it.
  useEffect(() => {
    if (!ready) return;
    const timers = [400, 1900].map((ms, i) => setTimeout(() => !touched.current && fitView(i ? 600 : 0), ms));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, across, data]);

  // Hovering a concept lights up its whole chain: what it builds on and what builds on it.
  const shown = useMemo(() => (hovered ? chainOf({ nodes, links }, hovered) : highlight?.length ? highlight : null), [hovered, highlight, nodes, links]);

  // Recolour / dim in place when mastery, selection, highlight or hover change.
  useEffect(() => {
    const hi = shown?.length ? new Set(shown) : null;
    for (const [id, v] of visuals.current) {
      const color = new THREE.Color(MASTERY_COLOR[mastery[id] ?? "untested"]);
      const dim = hi && !hi.has(id);
      v.sphere.material.color.copy(color).multiplyScalar(0.35);
      v.sphere.material.emissive.copy(color);
      v.sphere.material.emissiveIntensity = dim ? 0.12 : id === selectedId ? 1.6 : 0.75;
      v.sphere.material.opacity = dim ? 0.35 : 1;
      (v.label.material as THREE.SpriteMaterial).opacity = dim ? 0.25 : 1;
      v.group.scale.setScalar(id === selectedId ? 1.35 : id === hovered ? 1.22 : 1);
      // Gaps carry a quiet ring so they read even when colours are hard to tell apart.
      const ringMat = v.ring.material as THREE.SpriteMaterial;
      ringMat.color.set(MASTERY_COLOR.gap);
      ringMat.opacity = mastery[id] === "gap" ? (dim ? 0.15 : 0.55) : 0;
      v.ring.scale.setScalar(17);
    }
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
  useEffect(() => {
    const g = fg.current;
    if (!g || !autoRotate || reducedMotion()) return;
    const controls = g.controls() as unknown as { autoRotate: boolean; autoRotateSpeed: number };
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.7;
    spin.current = controls;
  }, [autoRotate]);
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
   * Frame the whole map. The library's own fit sizes the longest side against the shortest one, which leaves
   * a tall map tiny in a phone frame; this fits height and width separately, with room for the labels.
   */
  function fitView(ms: number) {
    safely(() => {
      const g = fg.current;
      const ns = data.nodes.filter((n) => n.x !== undefined);
      if (!g || !ns.length) return;
      const xs = ns.map((n) => n.x ?? 0), ys = ns.map((n) => n.y ?? 0), zs = ns.map((n) => n.z ?? 0);
      const mid = (a: number[]) => (Math.min(...a) + Math.max(...a)) / 2;
      const c = { x: mid(xs), y: mid(ys), z: mid(zs) };
      // Labels hang below each node and spread sideways, so pad for them.
      const halfH = (Math.max(...ys) - Math.min(...ys)) / 2 + 16;
      const spread = autoRotate ? Math.max(...ns.map((n) => Math.hypot((n.x ?? 0) - c.x, (n.z ?? 0) - c.z))) : (Math.max(...xs) - Math.min(...xs)) / 2;
      const halfW = spread + 30;
      const depth = autoRotate ? spread : (Math.max(...zs) - Math.min(...zs)) / 2;
      const cam = g.camera() as THREE.PerspectiveCamera;
      const t = Math.tan((cam.fov * Math.PI) / 360);
      const dist = Math.max(halfH / t, halfW / (t * ((width ?? 800) / height))) * 1.04 + depth;
      g.cameraPosition({ x: c.x, y: c.y, z: c.z + dist }, c, reducedMotion() ? 0 : ms);
    });
  }

  function flyTo(id: string) {
    const n = data.nodes.find((x) => x.id === id);
    if (!n || n.x === undefined || !fg.current) return;
    const dist = 140;
    const r = 1 + dist / Math.max(1, Math.hypot(n.x ?? 0, n.y ?? 0, n.z ?? 0));
    safely(() => fg.current?.cameraPosition({ x: (n.x ?? 0) * r, y: (n.y ?? 0) * r + 20, z: (n.z ?? 0) * r }, { x: n.x ?? 0, y: n.y ?? 0, z: n.z ?? 0 }, reducedMotion() ? 0 : 1000));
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

  const hiSet = shown?.length ? new Set(shown) : null;
  const endId = (e: string | GNode) => (typeof e === "string" ? e : e.id);
  const onPath = (l: GLink) => Boolean(hiSet && hiSet.has(endId(l.source)) && hiSet.has(endId(l.target)));

  return (
    <div
      ref={wrap}
      className="relative w-full overflow-hidden rounded-[var(--radius)] bg-night cursor-grab active:cursor-grabbing"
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
        dagMode={across ? "lr" : "bu"}
        dagLevelDistance={across ? 46 : 40}
        warmupTicks={60}
        cooldownTicks={90}
        onEngineStop={() => fitView(500)}
        enableNodeDrag={false}
        nodeLabel={(n) => `<b>${n.name}</b><br/><span style="opacity:.8">${n.summary.replace(/</g, "&lt;")}</span>`}
        nodeThreeObject={(n: GNode) => {
          const color = new THREE.Color(MASTERY_COLOR[mastery[n.id] ?? "untested"]);
          const mat = new THREE.MeshStandardMaterial({
            color: color.clone().multiplyScalar(0.35),
            emissive: color,
            emissiveIntensity: 0.75,
            roughness: 0.4,
            transparent: true,
            wireframe: !n.fromNotes,
          });
          const sphere = new THREE.Mesh(new THREE.SphereGeometry(n.fromNotes ? 5 : 4.2, 24, 16), mat);
          const label = makeLabel(n.name);
          const ring = ringSprite();
          // A larger invisible sphere makes small concepts easy to hover and tap.
          const hit = new THREE.Mesh(new THREE.SphereGeometry(10, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
          const group = new THREE.Group();
          group.add(hit, ring, sphere, label);
          visuals.current.set(n.id, { group, sphere, label, ring });
          return group;
        }}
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
    </div>
  );
}
