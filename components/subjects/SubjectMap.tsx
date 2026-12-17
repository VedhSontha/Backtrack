"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowRight, Network } from "lucide-react";
import { Map3D } from "@/components/map/Map3D";
import { MasteryStrip } from "@/components/ui/MasteryStrip";
import { canDraw3D, copyFor } from "@/components/dashboard/NextMoveHero";
import { masteryCounts, nextMove } from "@/lib/focus";
import { MASTERY_COLOR } from "@/lib/mastery";
import type { Graph, Mastery } from "@/lib/graph/types";

const noop = () => () => {};

/** The subject's map, shown first: what to study next on it, how much is understood, and a small live preview. */
export function SubjectMap({ mapId, title, graph, mastery }: { mapId: string; title: string; graph: Graph; mastery: Record<string, Mastery> }) {
  const draw3D = useSyncExternalStore(noop, canDraw3D, () => false);
  const move = nextMove(graph, mastery);
  const name = (id: string) => graph.nodes.find((n) => n.id === id)?.name ?? id;
  const c = copyFor(move, name, mapId);
  const focus = "nodeId" in move ? move.nodeId : null;
  const mapHref = `/app/map/${mapId}`;

  return (
    <section aria-labelledby="map-h" className="mt-8 card overflow-hidden grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <div className="p-5 sm:p-6 grid content-start gap-5 min-w-0">
        <div>
          <h2 id="map-h" className="text-2xl font-extrabold">Your study path</h2>
          <p className="text-sm text-muted break-words">{title} · learn it from the bottom up</p>
        </div>
        <div className="border-t border-ink/10 pt-4">
          <p className="text-sm font-bold text-indigo">Study next</p>
          <p className="mt-1 font-display text-[clamp(22px,2.6vw,30px)] font-extrabold leading-tight [overflow-wrap:anywhere]">{c.title}</p>
          <p className="mt-1 text-ink-2">{c.line}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={c.href} className="btn btn-primary">{c.action} <ArrowRight size={18} aria-hidden /></Link>
            {c.href !== mapHref && <Link href={mapHref} className="btn btn-soft"><Network size={18} aria-hidden /> Open map</Link>}
          </div>
        </div>
        <MasteryStrip counts={masteryCounts(graph, mastery)} />
      </div>
      <div className="min-w-0 bg-night text-paper">
        {draw3D ? (
          <Map3D nodes={graph.nodes} links={graph.links} mastery={mastery} selectedId={focus} height={380} />
        ) : (
          <ul className="grid gap-2 p-5">
            {[...graph.nodes].sort((a, b) => Number(b.id === focus) - Number(a.id === focus)).slice(0, 8).map((n) => (
              <li key={n.id} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl ${n.id === focus ? "bg-white/10 text-mint" : ""}`}>
                <span className="size-3 rounded-full" style={{ background: MASTERY_COLOR[mastery[n.id] ?? "untested"] }} aria-hidden />
                <span className="font-bold">{n.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
