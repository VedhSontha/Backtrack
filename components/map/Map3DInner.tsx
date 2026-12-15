"use client";

import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import ForceGraph3D, { type ForceGraphMethods, type NodeObject } from "react-force-graph-3d";
import * as THREE from "three";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import type { Mastery, MapLink, MapNode } from "@/lib/graph/types";
import { MASTERY_COLOR } from "@/lib/mastery";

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
};

type GNode = MapNode & NodeObject;
type GLink = { source: string | GNode; target: string | GNode; strength: number };
type Visual = { group: THREE.Group; sphere: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>; label: THREE.Sprite };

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
  ctx.strokeStyle = "rgba(10,31,27,0.9)";
  ctx.strokeText(text, w / 2, 36);
  ctx.fillStyle = "#f7f4e9";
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

export default function Map3DInner({ nodes, links, mastery, selectedId, highlight, onSelect, handleRef, height = 560 }: Map3DProps) {
  const fg = useRef<ForceGraphMethods<GNode, GLink> | undefined>(undefined);
  const wrap = useRef<HTMLDivElement>(null);
  const visuals = useRef(new Map<string, Visual>());
  const [width, setWidth] = useState(800);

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
    if (!g) return;
    const composer = g.postProcessingComposer();
    if (!composer.passes.some((p) => p instanceof UnrealBloomPass)) {
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), 0.7, 0.45, 0.62));
      // OutputPass last: tone mapping + sRGB conversion once, so the background keeps its true colour.
      composer.addPass(new OutputPass());
    }
    g.d3Force("charge")?.strength?.(-260);
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? g.resumeAnimation() : g.pauseAnimation()));
    if (wrap.current) io.observe(wrap.current);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recolour / dim in place when mastery, selection or highlight change.
  useEffect(() => {
    const hi = highlight?.length ? new Set(highlight) : null;
    for (const [id, v] of visuals.current) {
      const color = new THREE.Color(MASTERY_COLOR[mastery[id] ?? "untested"]);
      const dim = hi && !hi.has(id);
      v.sphere.material.color.copy(color).multiplyScalar(0.35);
      v.sphere.material.emissive.copy(color);
      v.sphere.material.emissiveIntensity = dim ? 0.12 : id === selectedId ? 1.6 : 0.75;
      v.sphere.material.opacity = dim ? 0.35 : 1;
      (v.label.material as THREE.SpriteMaterial).opacity = dim ? 0.25 : 1;
      v.group.scale.setScalar(id === selectedId ? 1.35 : 1);
    }
  }, [mastery, selectedId, highlight]);

  useImperativeHandle(handleRef, () => ({
    flyTo(id) {
      const n = data.nodes.find((x) => x.id === id);
      if (!n || n.x === undefined || !fg.current) return;
      const dist = 140;
      const r = 1 + dist / Math.max(1, Math.hypot(n.x ?? 0, n.y ?? 0, n.z ?? 0));
      safely(() => fg.current?.cameraPosition({ x: (n.x ?? 0) * r, y: (n.y ?? 0) * r + 20, z: (n.z ?? 0) * r }, { x: n.x ?? 0, y: n.y ?? 0, z: n.z ?? 0 }, 1200));
    },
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
      safely(() => fg.current?.zoomToFit(800, 40));
    },
  }));

  const hiSet = highlight?.length ? new Set(highlight) : null;
  const endId = (e: string | GNode) => (typeof e === "string" ? e : e.id);
  const onPath = (l: GLink) => Boolean(hiSet && hiSet.has(endId(l.source)) && hiSet.has(endId(l.target)));

  return (
    <div ref={wrap} className="relative w-full overflow-hidden rounded-[var(--radius)] bg-night" style={{ height }}>
      <ForceGraph3D<GNode, GLink>
        ref={fg}
        graphData={data}
        width={width}
        height={height}
        // The graph library skips colour management for the background, so pass the linear value of #0a1f1b.
        backgroundColor="#010303"
        showNavInfo={false}
        dagMode="bu"
        dagLevelDistance={40}
        cooldownTicks={140}
        onEngineStop={() => safely(() => fg.current?.zoomToFit(600, 50))}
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
          const group = new THREE.Group();
          group.add(sphere, label);
          visuals.current.set(n.id, { group, sphere, label });
          return group;
        }}
        linkColor={(l) => (onPath(l) ? "#ffdb64" : "rgba(207,224,212,0.35)")}
        linkWidth={(l) => (onPath(l) ? 1.6 : 0.4 + l.strength * 0.6)}
        linkOpacity={0.6}
        linkDirectionalParticles={(l) => (onPath(l) ? 4 : l.strength > 0.6 ? 1 : 0)}
        linkDirectionalParticleSpeed={0.006}
        linkDirectionalParticleWidth={(l) => (onPath(l) ? 2.4 : 1.2)}
        linkDirectionalParticleColor={(l) => (onPath(l) ? "#ffdb64" : "#cfe0d4")}
        onNodeClick={(n) => onSelect?.(n.id)}
      />
    </div>
  );
}
