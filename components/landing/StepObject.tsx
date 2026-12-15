"use client";

import { useEffect, useRef } from "react";
import type * as THREE from "three";

type Three = typeof import("three");

const C = {
  paper: 0xf6eddd,
  paperEdge: 0xe2d3b8,
  ink: 0x231c24,
  mint: 0x6fe3b4,
  indigo: 0x4349b8,
  gap: 0xc0435f,
  amber: 0xe0a434,
  green: 0x6cbf57,
  grey: 0x9a8f9c,
};

/** One small object per step, built from primitives so it loads instantly and costs nothing. */
function buildObjects(T: Three) {
  const mat = (color: number, rough = 0.7, metal = 0) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const M = {
    paper: mat(C.paper, 0.9),
    edge: mat(C.paperEdge, 0.9),
    ink: mat(C.ink, 0.55),
    mint: mat(C.mint, 0.45),
    indigo: mat(C.indigo, 0.4, 0.1),
    gap: mat(C.gap, 0.5),
    amber: mat(C.amber, 0.5),
    green: mat(C.green, 0.5),
    grey: mat(C.grey, 0.6),
    glass: new T.MeshStandardMaterial({ color: 0xd9ecff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28 }),
  };
  const box = (w: number, h: number, d: number, m: THREE.Material) => new T.Mesh(new T.BoxGeometry(w, h, d), m);
  const at = <O extends THREE.Object3D>(o: O, x = 0, y = 0, z = 0) => (o.position.set(x, y, z), o);

  // 1. Notes: a small stack of pages with ruled lines.
  const notes = new T.Group();
  for (let i = 0; i < 3; i++) {
    const sheet = new T.Group();
    sheet.add(box(1.7, 0.04, 2.2, i === 2 ? M.paper : M.edge));
    if (i === 2) for (let l = 0; l < 6; l++) sheet.add(at(box(l === 0 ? 0.9 : 1.25, 0.012, 0.05, l === 0 ? M.indigo : M.ink), -0.1 + (l === 0 ? -0.18 : 0), 0.026, -0.75 + l * 0.27));
    sheet.position.y = i * 0.07 - 0.1;
    sheet.rotation.y = (i - 1) * 0.12;
    notes.add(sheet);
  }
  notes.rotation.x = 0.5;

  // 2. The map: foundations at the bottom, one gap glowing.
  const map = new T.Group();
  const pts: [number, number, number, THREE.Material][] = [
    [-0.8, -0.9, 0.2, M.gap], [0.6, -0.9, -0.2, M.green], [0, -0.2, 0, M.gap], [-0.7, 0.45, -0.2, M.amber], [0.7, 0.4, 0.25, M.grey], [0, 1.05, 0, M.grey],
  ];
  const links = [[0, 2], [1, 2], [2, 3], [2, 4], [3, 5], [4, 5]];
  pts.forEach(([x, y, z, m]) => map.add(at(new T.Mesh(new T.SphereGeometry(0.2, 24, 16), m), x, y, z)));
  for (const [a, b] of links) {
    const A = new T.Vector3(pts[a][0], pts[a][1], pts[a][2]);
    const B = new T.Vector3(pts[b][0], pts[b][1], pts[b][2]);
    const len = A.distanceTo(B);
    const rod = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, len, 8), a === 0 || (a === 2 && b === 3) ? M.mint : M.ink);
    rod.position.copy(A).add(B).multiplyScalar(0.5);
    rod.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    map.add(rod);
  }

  // 3. Root cause: a magnifier.
  const lens = new T.Group();
  lens.add(new T.Mesh(new T.TorusGeometry(0.75, 0.12, 16, 48), M.indigo));
  lens.add(new T.Mesh(new T.CylinderGeometry(0.72, 0.72, 0.05, 40).rotateX(Math.PI / 2), M.glass));
  const handle = new T.Mesh(new T.CylinderGeometry(0.13, 0.16, 1.1, 20), M.ink);
  handle.position.set(0.86, -0.86, 0);
  handle.rotation.z = Math.PI / 4;
  lens.add(handle);
  lens.add(at(new T.Mesh(new T.SphereGeometry(0.16, 20, 14), M.gap), -0.12, -0.05, 0));
  lens.rotation.z = 0.15;

  // 4. Learn: an open book.
  const book = new T.Group();
  for (const side of [-1, 1]) {
    const half = new T.Group();
    half.add(at(box(1.1, 0.06, 1.5, M.indigo), side * 0.55, 0, 0));
    half.add(at(box(1.02, 0.12, 1.42, M.paper), side * 0.53, 0.09, 0));
    for (let l = 0; l < 4; l++) half.add(at(box(0.7, 0.01, 0.05, M.ink), side * 0.55, 0.155, -0.45 + l * 0.28));
    half.rotation.z = side * -0.18;
    book.add(half);
  }
  book.add(at(box(0.18, 0.04, 0.05, M.mint), 0.55, 0.2, 0.62));
  book.rotation.x = 0.55;

  // 5. Teach back: a speech bubble.
  const bubble = new T.Group();
  const s = new T.Shape();
  const w = 1.8, h = 1.2, r = 0.32;
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(-0.25, -h / 2);
  s.lineTo(-0.55, -h / 2 - 0.45);
  s.lineTo(-0.05, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const shell = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 4 }), M.mint);
  shell.position.z = -0.14;
  bubble.add(shell);
  for (let d = 0; d < 3; d++) bubble.add(at(new T.Mesh(new T.SphereGeometry(0.11, 16, 12), M.ink), -0.42 + d * 0.42, 0, 0.24));

  // 6. Find the flaw: three steps of working, the wrong one pulled out of line.
  const flaw = new T.Group();
  for (let i = 0; i < 3; i++) {
    const card = new T.Group();
    card.add(box(1.8, 0.42, 0.08, i === 1 ? M.paper : M.edge));
    card.add(at(box(1.1, 0.06, 0.02, M.ink), -0.2, 0.04, 0.05));
    if (i === 1) {
      for (const a of [-1, 1]) {
        const bar = at(box(0.07, 0.42, 0.06, M.gap), 0.7, 0, 0.08);
        bar.rotation.z = (a * Math.PI) / 4;
        card.add(bar);
      }
      card.position.set(0.35, 0, 0.35);
      card.rotation.y = -0.25;
    }
    card.position.y = 0.55 - i * 0.55;
    flaw.add(card);
  }

  // 7. Keep it: a desk calendar with check-in days marked.
  const cal = new T.Group();
  cal.add(box(1.8, 1.6, 0.16, M.paper));
  cal.add(at(box(1.8, 0.36, 0.18, M.indigo), 0, 0.62, 0.01));
  for (const x of [-0.5, 0.5]) {
    const ring = new T.Mesh(new T.TorusGeometry(0.12, 0.035, 10, 24), M.ink);
    ring.position.set(x, 0.84, 0);
    ring.rotation.y = Math.PI / 2;
    cal.add(ring);
  }
  const marked = new Set([1, 3, 7, 14]);
  for (let d = 0; d < 15; d++) {
    const col = d % 5, row = Math.floor(d / 5);
    cal.add(at(box(0.24, 0.2, 0.04, marked.has(d) ? M.mint : M.edge), -0.6 + col * 0.3, 0.2 - row * 0.32, 0.1));
  }

  return [notes, map, lens, book, bubble, flaw, cal];
}

const shortest = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));

/**
 * A lit object for the active step, on a turntable: pointer moves it within about ±0.7 rad, a slow turn
 * keeps it alive while hovered, and it eases back along the shortest path on leave. Renders only while moving.
 */
export function StepObject({ step, label }: { step: number; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ show(i: number): void; turn(): void } | null>(null);
  const stepRef = useRef(step);

  useEffect(() => {
    stepRef.current = step;
    api.current?.show(step);
  }, [step]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";

    import("three").then((T) => {
      if (disposed) return;
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      } catch {
        return; // no WebGL: the list still explains every step
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      el.appendChild(renderer.domElement);
      renderer.domElement.setAttribute("aria-hidden", "true");

      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(32, 1, 0.1, 50);
      camera.position.set(0, 1.1, 7);
      camera.lookAt(0, 0, 0);
      // One lighting recipe for the set: warm key, cool edge, low fill.
      const key = new T.DirectionalLight(0xfff1dc, 2.6);
      key.position.set(3, 4, 5);
      const rim = new T.DirectionalLight(0xa3a8f5, 1.6);
      rim.position.set(-4, 2, -3);
      scene.add(key, rim, new T.HemisphereLight(0xfff6e8, 0x8a7a6a, 0.9));

      // Soft contact shadow.
      const sc = document.createElement("canvas");
      sc.width = sc.height = 128;
      const g = sc.getContext("2d")!;
      const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      grad.addColorStop(0, "rgba(35,28,36,0.35)");
      grad.addColorStop(1, "rgba(35,28,36,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      const shadow = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = -1.45;
      scene.add(shadow);

      const objects = buildObjects(T);
      const pivots = objects.map((o) => {
        const pivot = new T.Group(); // neutral turntable pivot around the composed pose
        pivot.add(o);
        pivot.visible = false;
        scene.add(pivot);
        return pivot;
      });
      const BASE = -0.45; // composed three-quarter pose
      let current = stepRef.current;
      let yaw = BASE, pitch = 0, baseYaw = BASE;
      let hover = false, px = 0, py = 0, spin = 0;
      let enter = 1; // 0 → 1 as a new object arrives
      let frame = 0, last = performance.now(), visible = true;
      pivots[current].visible = true;

      const resize = () => {
        const w = el.clientWidth, h = el.clientHeight;
        renderer.setSize(w, h, false);
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        camera.aspect = w / Math.max(1, h);
        // Keep the widest object (with room to turn) inside narrow frames.
        camera.position.z = camera.aspect < 1 ? 7 / camera.aspect ** 0.6 : 7;
        camera.updateProjectionMatrix();
        kick();
      };

      const tick = (now: number) => {
        frame = 0;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (hover && !reduce) spin += 0.58 * dt;
        const target = baseYaw + (hover && !reduce ? px * 0.7 + spin : 0);
        const k = reduce ? 1 : 1 - Math.exp(-10 * dt);
        yaw += (target - yaw) * k;
        pitch += ((hover && !reduce ? -py * 0.25 : 0) - pitch) * k;
        enter = reduce ? 1 : Math.min(1, enter + dt / 0.35);
        const e = 1 - Math.pow(1 - enter, 3);
        const p = pivots[current];
        p.rotation.set(pitch, yaw + (1 - e) * 0.6, 0);
        p.scale.setScalar(0.82 + 0.18 * e);
        renderer.render(scene, camera);
        const settled = Math.abs(target - yaw) < 0.0005 && Math.abs(pitch) < 0.0005 && enter >= 1 && !hover;
        if (!settled && visible) frame = requestAnimationFrame(tick);
      };
      const kick = () => {
        if (!frame && visible) {
          last = performance.now();
          frame = requestAnimationFrame(tick);
        }
      };

      const onMove = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        px = ((e.clientX - r.left) / r.width) * 2 - 1;
        py = ((e.clientY - r.top) / r.height) * 2 - 1;
        kick();
      };
      const onEnter = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        hover = true;
        onMove(e);
      };
      const onLeave = () => {
        hover = false;
        // Return along the shortest path, not a long rewind after a long hover.
        yaw = baseYaw + shortest(yaw - baseYaw);
        spin = 0;
        kick();
      };
      el.addEventListener("pointerenter", onEnter);
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
      el.addEventListener("pointercancel", onLeave);
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      const io = new IntersectionObserver(([en]) => {
        visible = en.isIntersecting;
        if (visible) kick();
      });
      io.observe(el);
      resize();

      api.current = {
        show(i) {
          if (i === current) return;
          pivots[current].visible = false;
          current = i;
          pivots[current].visible = true;
          enter = 0;
          kick();
        },
        turn() {
          baseYaw += Math.PI / 2;
          kick();
        },
      };
      api.current.show(stepRef.current);

      cleanup = () => {
        cancelAnimationFrame(frame);
        ro.disconnect();
        io.disconnect();
        el.removeEventListener("pointerenter", onEnter);
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
        el.removeEventListener("pointercancel", onLeave);
        scene.traverse((o) => {
          const m = o as THREE.Mesh;
          m.geometry?.dispose();
          const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
          mats.forEach((x) => x.dispose());
        });
        renderer.dispose();
        renderer.domElement.remove();
        api.current = null;
      };
    });
    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div className="relative">
      <div ref={host} className="aspect-[4/3] w-full touch-pan-y" />
      <button type="button" className="absolute bottom-2 right-2 btn btn-ghost btn-sm" onClick={() => api.current?.turn()} aria-label={`Turn the ${label} model`}>
        Turn
      </button>
    </div>
  );
}
