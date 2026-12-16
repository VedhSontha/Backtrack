import * as THREE from "three";
import type { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { Mastery } from "@/lib/graph/types";
import { MASTERY_COLOR } from "@/lib/mastery";

export type Visual = {
  group: THREE.Group;
  sphere: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
  label: CSS2DObject;
  ring: THREE.Sprite;
  glow: THREE.Sprite;
  born: number;
  weight: number;
  wave?: number;
  pulse?: number;
  last?: number;
};

export function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
}

export function watchMotion(change: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  const observer = new MutationObserver(change);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  query.addEventListener("change", change);
  return () => {
    query.removeEventListener("change", change);
    observer.disconnect();
  };
}

// The two small alpha masks are shared across concepts. Neither should enlarge the pointer target.
const textures = new Map<string, THREE.CanvasTexture>();
export function halo(kind: "glow" | "ring") {
  let map = textures.get(kind);
  if (!map) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    if (kind === "ring") {
      ctx.strokeStyle = "white";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(64, 64, 52, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const light = ctx.createRadialGradient(64, 64, 12, 64, 64, 64);
      light.addColorStop(0, "#fff");
      light.addColorStop(0.35, "#ffffff44");
      light.addColorStop(1, "#ffffff00");
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, 128, 128);
    }
    map = new THREE.CanvasTexture(c);
    textures.set(kind, map);
  }
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending }));
  sprite.raycast = () => {};
  return sprite;
}

export function growth(now: number, born: number) {
  return 1 - Math.pow(1 - THREE.MathUtils.clamp((now - born) / 410, 0, 1), 3);
}

/** Advance the existing mesh, including any independent pulse or ripple still in flight. */
export function paint(v: Visual, status: Mastery, active: boolean, dim: boolean, lit: boolean, now: number, reduce: boolean) {
  const amount = reduce ? 1 : growth(now, v.born);
  const mix = reduce || !v.last ? 1 : 1 - Math.exp(-Math.min(48, now - v.last) / 72);
  v.last = now;
  const color = new THREE.Color(status === "untested" ? "#b4abe1" : MASTERY_COLOR[status]);
  const light = lit && status === "untested" ? new THREE.Color("#80ead0") : color;
  const mat = v.sphere.material;
  mat.color.lerp(color, mix);
  mat.emissive.lerp(light, mix);
  mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, dim ? 0.05 : active ? 0.94 : lit ? 0.6 : 0.2, mix);
  mat.opacity = THREE.MathUtils.lerp(mat.opacity, amount * (dim ? 0.24 : 1), mix);
  const el = v.label.element;
  const state = dim ? "dim" : active ? "active" : lit ? "path" : "";
  if (el.dataset.state !== state) el.dataset.state = state;
  if ((el.dataset.wait === "1") !== (amount < 0.48)) el.dataset.wait = amount < 0.48 ? "1" : "";
  v.glow.material.color.lerp(light, mix);
  v.glow.material.opacity = THREE.MathUtils.lerp(v.glow.material.opacity, amount * (dim ? 0 : active ? 0.6 : lit ? 0.46 : 0.24), mix);
  v.glow.scale.setScalar(38);
  v.group.scale.setScalar(THREE.MathUtils.lerp(v.group.scale.x, Math.max(0.001, v.weight * amount * (active ? 1.28 : 1)), mix));
  const wave = reduce || v.wave === undefined ? 1 : THREE.MathUtils.clamp((now - v.wave) / 820, 0, 1);
  const pulsing = !reduce && v.pulse !== undefined ? THREE.MathUtils.clamp((now - v.pulse) / 500, 0, 1) : 1;
  const ripple = wave > 0 && wave < 1;
  v.ring.material.color.set(ripple ? "#76efb3" : status === "gap" ? MASTERY_COLOR.gap : "#96ffdc");
  v.ring.material.opacity = ripple ? 0.96 * (1 - wave) : active || status === "gap" ? (dim ? 0.15 : 0.8) : 0;
  v.ring.scale.setScalar(ripple ? 16 + 34 * (1 - (1 - wave) ** 3) : 17);
  v.sphere.scale.setScalar(1 + 0.28 * Math.sin(Math.PI * Math.min(wave, pulsing)));
}
