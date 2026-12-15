"use client";

import { useSyncExternalStore } from "react";
import { Map3D } from "@/components/map/Map3D";
import { demoGraph, demoMastery } from "@/lib/demo/calculus";
import { recoveryPath } from "@/lib/graph/unlock";
import { MASTERY_COLOR } from "@/lib/mastery";

const PATH = recoveryPath(demoGraph, "fractions", "chain-rule");

function stillOnly(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce") return true;
  try {
    const c = document.createElement("canvas");
    return !(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return true;
  }
}
const noop = () => () => {};

/** A still, readable stand-in for the 3D map (reduced motion, no WebGL, first paint). */
function StillMap() {
  return (
    <ol className="grid gap-2 p-6" aria-label="Example path back from Chain rule">
      {PATH.map((id, i) => {
        const n = demoGraph.nodes.find((x) => x.id === id)!;
        const m = demoMastery[id] ?? "untested";
        return (
          <li key={id} className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3 text-[#ece2d0]" style={{ marginLeft: `${i * 14}px` }}>
            <span className="size-3 rounded-full" style={{ background: MASTERY_COLOR[m] }} aria-hidden />
            <span className="font-bold">{n.name}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function HeroMap() {
  const still = useSyncExternalStore(noop, stillOnly, () => true);
  return (
    <div className="relative rounded-[28px] bg-night shadow-[0_30px_70px_#1a0b2266] ring-1 ring-white/10 overflow-hidden">
      {still ? (
        <StillMap />
      ) : (
        <div role="img" aria-label="Example 3D concept map from calculus notes, with the path from Fractions up to Chain rule glowing">
          <Map3D nodes={demoGraph.nodes} links={demoGraph.links} mastery={demoMastery} highlight={PATH} selectedId="fractions" height={460} />
        </div>
      )}
    </div>
  );
}
