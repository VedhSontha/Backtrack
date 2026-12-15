"use client";

import { useState, useSyncExternalStore } from "react";
import { Map3D } from "@/components/map/Map3D";
import { demoGraph, demoMastery } from "@/lib/demo/calculus";
import { recoveryPath } from "@/lib/graph/unlock";
import { MASTERY_COLOR } from "@/lib/mastery";
import { rootCauseOf } from "@/lib/graph/chain";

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

const name = (id: string) => demoGraph.nodes.find((n) => n.id === id)?.name ?? id;

/** What the taped card says for the concept a visitor clicked. */
function cardFor(id: string) {
  const root = rootCauseOf(demoGraph, demoMastery, id);
  if (!root) return { root: null, title: name(id), line: `${name(id)} and everything under it are solid in this sample. Try one with a red node above it.`, path: [id] };
  if (root === id) return { root, title: name(id), line: `${name(id)} itself is the gap here. Everything it needs is already in place.`, path: [id] };
  return { root, title: name(root), line: `${name(id)} keeps going wrong because ${name(root)}, underneath it, is still shaky.`, path: recoveryPath(demoGraph, root, id) };
}

export function HeroMap() {
  const still = useSyncExternalStore(noop, stillOnly, () => true);
  const [picked, setPicked] = useState("chain-rule");
  const card = cardFor(picked);
  return (
    <>
      <div className="relative rounded-[28px] bg-night shadow-[0_30px_70px_#2a1f1a40] ring-1 ring-ink/10 overflow-hidden">
        {still ? (
          <StillMap />
        ) : (
          <div role="img" aria-label="Example 3D concept map from calculus notes. Click a concept to see what's underneath it.">
            <Map3D nodes={demoGraph.nodes} links={demoGraph.links} mastery={demoMastery} highlight={card.path} selectedId={card.root ?? picked} onSelect={setPicked} height={460} autoRotate />
          </div>
        )}
        {!still && <p className="pointer-events-none absolute top-3 right-4 text-xs text-[#d9ccbd]">Click any concept</p>}
      </div>
      <div className="print-card relative -mt-3 mx-3 sm:mx-0 sm:mt-0 sm:absolute sm:-bottom-10 sm:-left-8 max-w-[300px] p-4 rotate-[-2deg] sm:rotate-[-3deg] text-ink" aria-live="polite">
        <p className="text-sm text-muted">{card.root ? "Your root cause" : "No gap underneath"}</p>
        <p className="font-display text-2xl font-extrabold leading-tight">{card.title}</p>
        <p className="text-sm mt-1">{card.line}</p>
      </div>
    </>
  );
}
