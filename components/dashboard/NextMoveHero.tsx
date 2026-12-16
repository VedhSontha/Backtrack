"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowRight, CalendarClock, Clock3, ScanSearch } from "lucide-react";
import { Map3D } from "@/components/map/Map3D";
import { LocalDay } from "@/components/planner/Countdown";
import { estimateMinutes } from "@/lib/graph/unlock";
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
        kicker: "Your biggest gap",
        title: name(move.nodeId),
        line: move.unlocks
          ? `Fix this and ${move.unlocks} ${move.unlocks === 1 ? "concept" : "concepts"} above it stop being blocked.`
          : "Your answers showed a gap here. Start with a short lesson, then try a fresh question.",
        action: "Start the lesson",
        href: `/app/map/${mapId}/lesson?node=${encodeURIComponent(move.nodeId)}`,
      };
    case "teachback":
      return {
        kicker: "Nearly solid",
        title: name(move.nodeId),
        line: "You got it right, but with some doubt. Explaining it in your own words is the quickest way to make it stick.",
        action: "Explain it back",
        href: `/app/map/${mapId}/teachback?node=${encodeURIComponent(move.nodeId)}`,
      };
    case "diagnose":
      return {
        kicker: "First check",
        title: name(move.nodeId),
        line: "A few questions will show which earlier ideas need work. Your first check sets the starting point.",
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

/** One primary action, with scheduled revision and supporting evidence kept nearby. */
export function NextMoveHero({ map, move, due = [], upcoming, subject }: {
  map: HeroMap | null; move: NextMove; due?: string[]; upcoming?: { name: string; iso: string }; subject?: string;
}) {
  const draw3D = useSyncExternalStore(noop, canDraw3D, () => false);
  const name = (id: string) => map?.graph.nodes.find((n) => n.id === id)?.name ?? id;
  const revise = due.length > 0 && (move.kind === "done" || move.kind === "diagnose");
  const c = revise
    ? { kicker: "Revision due", title: due[0], line: "Start with the oldest check. One question per concept will show what you still remember.", action: "Start revision", href: "/app/review" }
    : move.kind === "upload" && subject
      ? { ...copyFor(move, name, null), action: "Add your notes", href: `/app/subjects/${subject}` }
      : copyFor(move, name, map?.id ?? null);
  const focus = !revise && "nodeId" in move ? move.nodeId : null;
  const minutes = revise ? due.length : move.kind === "diagnose" ? 3
    : focus && map ? estimateMinutes([focus], map.mastery) : 0;

  return (
    <section aria-labelledby="move-h" className="relative isolate overflow-clip bg-sand text-ink">
      <Contours />
      <div className="px-5 md:px-10 pt-8 pb-10 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-center">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-bold">
            <span className="text-indigo">{map ? "Study next" : "Your first map"}</span>
            {minutes > 0 && <span className="inline-flex items-center gap-1.5 text-ink-2"><Clock3 size={16} aria-hidden /> About {minutes} min</span>}
          </div>
          <h1 id="move-h" className="font-display [overflow-wrap:anywhere] text-[clamp(36px,4.6vw,64px)] font-extrabold leading-[0.95] tracking-[-0.04em]">{c.title}</h1>
          <p className="mt-3 text-lg text-ink-2 max-w-[32em]"><strong className="text-ink">{c.kicker}.</strong> {c.line}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={c.href} className="btn btn-primary">{c.action} <ArrowRight size={18} aria-hidden /></Link>
            <Link href="/app/xray" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-ink-2 hover:underline"><ScanSearch size={18} aria-hidden /> X-ray a mistake</Link>
          </div>
          {map && (
            <div className="mt-6 max-w-md border-t border-ink/15 pt-4">
              <div className="mb-5 flex items-start gap-2 text-sm text-ink-2">
                <CalendarClock size={17} aria-hidden className="mt-0.5 shrink-0" />
                {due.length ? (
                  <Link href="/app/review" className="font-bold underline-offset-4 hover:underline">
                    {due.length} {due.length === 1 ? "check" : "checks"} due · {revise ? "One question each" : `${due[0]}${due.length > 1 ? ` + ${due.length - 1} more` : ""} · ~${due.length} min`}
                  </Link>
                ) : upcoming ? (
                  <span><strong>Next revision · <LocalDay iso={upcoming.iso} /></strong> · {upcoming.name} · ~1 min</span>
                ) : <span><strong>No revision scheduled.</strong> Your first understood concept starts a review schedule.</span>}
              </div>
              <p className="text-sm text-muted mb-2">{map.subjectName} · {map.title}</p>
              <MasteryStrip counts={masteryCounts(map.graph, map.mastery)} tone="light" />
            </div>
          )}
        </div>
        {map && (
          <div className="min-w-0">
          <div className="rounded-[24px] bg-night text-paper ring-1 ring-white/10 overflow-hidden">
            {draw3D ? (
              <Map3D nodes={map.graph.nodes} links={map.graph.links} mastery={map.mastery} selectedId={focus} height={420} />
            ) : (
              <ul className="grid gap-2 p-6">
                {[...map.graph.nodes].sort((a, b) => Number(b.id === focus) - Number(a.id === focus)).slice(0, 8).map((n) => (
                  <li key={n.id} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl ${n.id === focus ? "bg-white/10 text-mint" : ""}`}>
                    <span className="size-3 rounded-full" style={{ background: MASTERY_COLOR[map.mastery[n.id] ?? "untested"] }} aria-hidden />
                    <span className="font-bold">{n.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link href={`/app/map/${map.id}${focus && move.kind === "lesson" ? `?root=${encodeURIComponent(focus)}` : ""}`} className="mt-3 inline-flex items-center gap-1.5 min-h-11 font-bold text-ink-2 underline underline-offset-4 decoration-ink/30 hover:decoration-indigo">
            Open the full map <ArrowRight size={16} aria-hidden />
          </Link>
          </div>
        )}
        {!map && (
          <aside className="print-card p-6 sm:p-8 max-w-md md:rotate-1">
            <h2 className="font-display text-xl font-extrabold">What to bring</h2>
            <p className="mt-2 text-ink-2">One PDF or a few paragraphs of notes. Pick a topic you’ve tried to learn more than once.</p>
            <Link className="inline-flex min-h-11 items-center gap-2 mt-2 text-indigo font-bold" href="/try">Try a sample diagnosis <ArrowRight size={16} aria-hidden /></Link>
          </aside>
        )}
      </div>
    </section>
  );
}
