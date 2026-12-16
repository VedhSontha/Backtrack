"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowRight, ScanSearch } from "lucide-react";
import { Map3D } from "@/components/map/Map3D";
import { Contours } from "@/components/landing/Contours";
import { MasteryStrip } from "@/components/ui/MasteryStrip";
import type { Graph, Mastery } from "@/lib/graph/types";
import type { NextMove } from "@/lib/focus";
import { masteryCounts } from "@/lib/focus";
import { MASTERY_COLOR } from "@/lib/mastery";

function canDraw3D(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce") return false;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
const noop = () => () => {};

export type HeroMap = { id: string; title: string; subjectName: string; graph: Graph; mastery: Record<string, Mastery> };

function copyFor(move: NextMove, name: (id: string) => string, mapId: string | null) {
  switch (move.kind) {
    case "lesson":
      return {
        kicker: "Your weakest spot",
        title: name(move.nodeId),
        line: move.unlocks
          ? `Fix this and ${move.unlocks} ${move.unlocks === 1 ? "concept" : "concepts"} above it stop being blocked.`
          : "Everything else on this map leans on it in some way. Start here.",
        action: `Learn ${name(move.nodeId)}`,
        href: `/app/map/${mapId}/lesson?node=${encodeURIComponent(move.nodeId)}`,
      };
    case "teachback":
      return {
        kicker: "Nearly solid",
        title: name(move.nodeId),
        line: "You got it right, but with some doubt. Explaining it in your own words is the quickest way to make it stick.",
        action: `Explain ${name(move.nodeId)}`,
        href: `/app/map/${mapId}/teachback?node=${encodeURIComponent(move.nodeId)}`,
      };
    case "diagnose":
      return {
        kicker: "Start at the top",
        title: name(move.nodeId),
        line: "Answer a few questions on the hardest topic. Backtrack digs down until it finds what's actually missing.",
        action: "Find my root cause",
        href: `/app/map/${mapId}/rootcause?node=${encodeURIComponent(move.nodeId)}`,
      };
    case "done":
      return {
        kicker: "Every concept understood",
        title: "Keep it that way",
        line: "Quick one-question checks bring back anything that starts to slip.",
        action: "Open my map",
        href: `/app/map/${mapId}`,
      };
    case "upload":
      return {
        kicker: "First step",
        title: "Drop in your notes",
        line: "A PDF or pasted text. Backtrack builds a map of how the ideas connect, then finds the one you're missing.",
        action: "Add a subject",
        href: "/app/subjects",
      };
  }
}

/** The dashboard's opening screen: where you stand on your latest map, and the one thing to do next. */
export function NextMoveHero({ map, move }: { map: HeroMap | null; move: NextMove }) {
  const draw3D = useSyncExternalStore(noop, canDraw3D, () => false);
  const name = (id: string) => map?.graph.nodes.find((n) => n.id === id)?.name ?? id;
  const c = copyFor(move, name, map?.id ?? null);
  const focus = "nodeId" in move ? move.nodeId : null;

  return (
    <section aria-labelledby="move-h" className="relative isolate overflow-clip bg-sand text-ink">
      <Contours />
      <div className="px-5 md:px-10 pt-8 pb-10 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-center">
        <div className="min-w-0">
          <h1 id="move-h" className="font-display text-[clamp(40px,5.6vw,72px)] font-extrabold leading-[0.95] tracking-[-0.04em]">{c.title}</h1>
          <p className="mt-3 text-lg text-ink-2 max-w-[32em]"><strong className="text-ink">{c.kicker}.</strong> {c.line}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={c.href} className="btn btn-primary">{c.action} <ArrowRight size={18} aria-hidden /></Link>
            <Link href="/app/xray" className="btn btn-ghost"><ScanSearch size={18} aria-hidden /> X-ray a mistake</Link>
          </div>
          {map && (
            <div className="mt-8 max-w-md">
              <p className="text-sm text-muted mb-2">{map.subjectName} · {map.title}</p>
              <MasteryStrip counts={masteryCounts(map.graph, map.mastery)} tone="light" />
            </div>
          )}
        </div>
        {map && (
          <div className="min-w-0">
          <div className="rounded-[24px] bg-night ring-1 ring-white/10 overflow-hidden">
            {draw3D ? (
              <Map3D nodes={map.graph.nodes} links={map.graph.links} mastery={map.mastery} selectedId={focus} height={420} />
            ) : (
              <ul className="grid gap-2 p-6">
                {map.graph.nodes.slice(0, 8).map((n) => (
                  <li key={n.id} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl ${n.id === focus ? "bg-ink/5" : ""}`}>
                    <span className="size-3 rounded-full" style={{ background: MASTERY_COLOR[map.mastery[n.id] ?? "untested"] }} aria-hidden />
                    <span className="font-bold">{n.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link href={`/app/map/${map.id}${focus ? `?root=${encodeURIComponent(focus)}` : ""}`} className="mt-3 inline-flex items-center gap-1.5 min-h-11 font-bold text-ink-2 underline underline-offset-4 decoration-ink/30 hover:decoration-indigo">
            Open the full map <ArrowRight size={16} aria-hidden />
          </Link>
          </div>
        )}
      </div>
    </section>
  );
}
