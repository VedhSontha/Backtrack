"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Boxes, Hand, List, Maximize2, Minimize2, Scan, Rotate3D, Sparkles, X } from "lucide-react";
import type { Graph, Mastery } from "@/lib/graph/types";
import { afterFixing, estimateMinutes, recoveryPath, unlocks } from "@/lib/graph/unlock";
import { addTopics } from "@/app/app/subjects/actions";
import { MASTERY_LABEL } from "@/lib/mastery";
import { Map3D, type Map3DHandle } from "./Map3D";
import { MapList } from "./MapList";
import { NodePanel } from "./NodePanel";
import { Legend } from "./Legend";
import { Segmented } from "@/components/ui/Segmented";
import { levelsOf, startsAsList } from "@/lib/graph/layout";

function prefersList(): boolean {
  if (typeof window === "undefined") return false;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
  let webgl = false;
  try {
    const c = document.createElement("canvas");
    webgl = Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webgl = false;
  }
  return reduce || !webgl;
}
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const NARROW = "(max-width: 639px)";
const subscribeNarrow = (cb: () => void) => {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export function MapView({
  mapId,
  subjectId,
  graph,
  mastery,
  isNew,
  missingTopicIds,
  root,
  target,
}: {
  mapId: string;
  subjectId: string;
  graph: Graph;
  mastery: Record<string, Mastery>;
  isNew: boolean;
  missingTopicIds: string[];
  root?: string | null;
  target?: string | null;
}) {
  const router = useRouter();
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const expand = useRef<HTMLButtonElement>(null);
  const [full, setFull] = useState(false);
  const [height, setHeight] = useState(560);
  const [miss, setMiss] = useState(false);
  const handle = useRef<Map3DHandle>(null);
  const autoList = useSyncExternalStore(subscribe, prefersList, () => false);
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches, () => false);
  const crowded = useMemo(() => levelsOf(graph.nodes, graph.links).widest >= 4, [graph]);
  const [view, setView] = useState<"3d" | "list" | null>(null);
  const [dragMode, setDragMode] = useState<"pan" | "rotate">("pan");
  const mode = view ?? (autoList || startsAsList({ crowded, narrow }) ? "list" : "3d");
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [after, setAfter] = useState(false);
  const [toast, setToast] = useState(isNew && missingTopicIds.length > 0);
  const [adding, start] = useTransition();

  const name = (id: string) => graph.nodes.find((n) => n.id === id)?.name ?? id;
  const rootOk = root && graph.nodes.some((n) => n.id === root) ? root : null;
  const opened = useMemo(() => (rootOk ? unlocks(graph, rootOk, mastery) : []), [graph, rootOk, mastery]);
  const path = useMemo(() => (rootOk && target ? recoveryPath(graph, rootOk, target) : []), [graph, rootOk, target]);
  const minutes = estimateMinutes(path.length ? path : rootOk ? [rootOk] : [], mastery);

  const shownMastery = useMemo(() => (after && rootOk ? afterFixing(mastery, rootOk) : mastery), [after, rootOk, mastery]);
  const highlight = after && rootOk ? [rootOk, ...opened] : path.length ? path : null;
  // The details panel shows the view the map shows, and says when that's the After preview rather than now.
  const panelNote =
    !after || !rootOk || !selected
      ? null
      : selected === rootOk
        ? `After view: as if ${name(rootOk)} were fixed. Right now it's marked ${MASTERY_LABEL[mastery[rootOk] ?? "untested"]}.`
        : opened.includes(selected)
          ? `After view: unlocked once ${name(rootOk)} is fixed.`
          : null;

  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === frame.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  useEffect(() => {
    if (!full || !canvas.current) return;
    const observer = new ResizeObserver(([entry]) => setHeight(Math.max(180, Math.floor(entry.contentRect.height))));
    observer.observe(canvas.current);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Where native fullscreen is unavailable, keep keyboard focus inside the expanded workspace.
    const outside: HTMLElement[] = [];
    for (let el: HTMLElement | null = frame.current; el && el !== document.body; el = el.parentElement) {
      for (const sibling of el.parentElement?.children ?? []) {
        if (sibling !== el && sibling instanceof HTMLElement && !sibling.inert) {
          sibling.setAttribute("inert", "");
          outside.push(sibling);
        }
      }
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.fullscreenElement) setFull(false);
    };
    document.addEventListener("keydown", escape);
    return () => {
      observer.disconnect();
      document.body.style.overflow = previous;
      outside.forEach((el) => { el.inert = false; });
      document.removeEventListener("keydown", escape);
    };
  }, [full]);

  async function toggleFullscreen() {
    if (full) {
      if (document.fullscreenElement === frame.current) await document.exitFullscreen();
      setFull(false);
      expand.current?.focus({ preventScroll: true });
      return;
    }
    if (document.fullscreenEnabled && frame.current?.requestFullscreen) {
      try {
        await frame.current.requestFullscreen();
        return;
      } catch { /* Embedded browsers can decline fullscreen. Fill the viewport instead. */ }
    }
    setFull(true);
  }

  function select(id: string) {
    setMiss(false);
    setSelected(id);
    handle.current?.flyTo(id);
  }

  function search(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;
    const hit = graph.nodes.find((n) => n.name.toLowerCase() === q) ?? graph.nodes.find((n) => n.name.toLowerCase().includes(q));
    if (hit) select(hit.id);
    else setMiss(true);
  }

  return (
    <div className="grid gap-4">
      {toast && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-mint px-4 py-3" role="status">
          <Sparkles size={18} aria-hidden />
          <p className="flex-1 font-semibold">Your map has {graph.nodes.length} concepts. Add the {missingTopicIds.length} new ones to your topic checklist?</p>
          <button
            className="btn btn-soft btn-sm bg-card" disabled={adding}
            onClick={() =>
              start(async () => {
                await addTopics(subjectId, missingTopicIds.map(name), missingTopicIds);
                setToast(false);
                router.refresh();
              })
            }
          >
            {adding ? "Adding…" : "Add as topics"}
          </button>
          <button className="grid place-items-center size-10 rounded-full hover:bg-mint-dark/40" onClick={() => setToast(false)} aria-label="Dismiss"><X size={18} aria-hidden /></button>
        </div>
      )}

      {rootOk && (
        <div className="rounded-2xl bg-sand text-ink p-4 sm:p-5 flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-60">
            <p className="font-display text-xl font-extrabold">
              Fixing <span className="text-indigo">{name(rootOk)}</span> unlocks {opened.length} {opened.length === 1 ? "concept" : "concepts"}
            </p>
            <p className="text-muted text-sm mt-1">
              {opened.slice(0, 4).map(name).join(", ")}
              {opened.length > 4 ? ` and ${opened.length - 4} more` : ""}
              {minutes ? ` · about ${minutes} min to get back on track (rough estimate)` : ""}
            </p>
          </div>
          <Segmented
            label="Before or after fixing it"
            options={[
              { value: "now", label: "Now" },
              { value: "after", label: "After" },
            ]}
            value={after ? "after" : "now"}
            onChange={(v) => setAfter(v === "after")}
            className="rounded-xl bg-ink/5 p-1"
            itemClass="min-h-11 px-4 rounded-lg text-sm font-bold"
            activeClass="bg-mint text-ink"
            indicatorClass="bg-mint"
          />
        </div>
      )}

      <div ref={frame} className={full ? "map-full" : "grid min-w-0 gap-4"}>
      <div className="map-tools grid sm:flex flex-wrap items-center gap-1.5 sm:gap-2">
        <form onSubmit={search} className="flex gap-2 flex-1 min-w-0 sm:min-w-[14rem]" role="search">
          <label htmlFor="map-search" className="sr-only">Find a concept</label>
          <input id="map-search" list="map-concepts" className="field min-w-0 flex-1" placeholder="Find a concept" value={query} onChange={(e) => { setQuery(e.target.value); setMiss(false); }} />
          <datalist id="map-concepts">{graph.nodes.map((n) => <option key={n.id} value={n.name} />)}</datalist>
          <button className="btn btn-soft shrink-0">Find</button>
        </form>
        <Segmented
          label="Map view"
          options={[
            { value: "3d", label: <><Boxes size={16} aria-hidden /> 3D</> },
            { value: "list", label: <><List size={16} aria-hidden /> List</> },
          ]}
          value={mode}
          onChange={setView}
          className="rounded-xl bg-paper-2 p-1"
          itemClass="min-h-11 px-4 rounded-lg text-sm font-bold inline-flex items-center gap-1.5"
          activeClass="bg-card text-ink shadow-[0_1px_2px_#2a1f1a1f] ring-1 ring-ink/10"
          idleClass="text-ink-2"
          indicatorClass="bg-card shadow-[0_1px_2px_#2a1f1a1f] ring-1 ring-ink/10"
        />
        {mode === "3d" && (
          <div className="flex items-center gap-1">
            <Segmented
              label="Drag map to"
              options={[
                { value: "pan", label: <><Hand size={16} aria-hidden /> Pan</> },
                { value: "rotate", label: <><Rotate3D size={16} aria-hidden /> Rotate</> },
              ]}
              value={dragMode}
              onChange={setDragMode}
              className="rounded-xl bg-paper-2 p-1"
              itemClass="min-h-11 px-2 sm:px-3 rounded-lg text-sm font-bold inline-flex items-center gap-1.5"
              activeClass="bg-card text-ink shadow-[0_1px_2px_#2a1f1a1f] ring-1 ring-ink/10"
              idleClass="text-ink-2"
              indicatorClass="bg-card shadow-[0_1px_2px_#2a1f1a1f] ring-1 ring-ink/10"
            />
            <button className="grid place-items-center size-11 rounded-full bg-paper-2" onClick={() => handle.current?.fit()} aria-label="Show the whole map" title="Show the whole map"><Scan size={18} aria-hidden /></button>
          </div>
        )}
        <button ref={expand} className="map-expand grid place-items-center size-11 rounded-full bg-paper-2" onClick={toggleFullscreen}
          aria-label={full ? "Exit fullscreen" : "Open fullscreen"} title={full ? "Exit fullscreen" : "Open fullscreen"}>
          {full ? <Minimize2 size={18} aria-hidden /> : <Maximize2 size={18} aria-hidden />}
        </button>
        {miss && <p role="status" className="w-full text-sm font-semibold text-muted">No matching concept. Try a shorter name or browse the list.</p>}
      </div>

      {/* The concept panel sits beside the map from 1280 px; below that it opens as a sheet, so the map keeps the full width. */}
      <div className={full ? `map-full-body ${selected ? "xl:grid-cols-[1fr_340px]" : ""}` : "grid gap-4 xl:grid-cols-[1fr_340px]"}>
        <div ref={canvas} className={full ? "min-h-0 min-w-0 overflow-auto" : "min-w-0"}>
          {mode === "3d" ? (
            <>
              <Map3D height={full ? height : 560} handleRef={handle} dragMode={dragMode} nodes={graph.nodes} links={graph.links} mastery={shownMastery} selectedId={selected} highlight={highlight} onSelect={select} />
              {!full && <p className="mt-2 text-sm text-muted">
                {dragMode === "pan" ? "Drag to move. Shift-drag to rotate." : "Drag to rotate. Shift-drag to move."} Scroll or pinch to zoom. Tap a concept to open it.
              </p>}
            </>
          ) : (
            <div className="card p-5">
              <MapList graph={graph} mastery={shownMastery} selectedId={selected} highlight={highlight} onSelect={setSelected} />
            </div>
          )}
          {!full && <div className="mt-3"><Legend /></div>}
        </div>
        {selected ? (
          <NodePanel mapId={mapId} graph={graph} nodeId={selected} mastery={shownMastery} note={panelNote} onSelect={select} onClose={() => setSelected(null)} />
        ) : !full && (
          <aside className="card p-5 content-start gap-2 hidden xl:grid">
            <h2 className="text-xl font-extrabold">Pick a concept</h2>
            <p className="text-muted">Click any concept to see what it needs first, then let Backtrack find out why it isn&apos;t clicking.</p>
          </aside>
        )}
      </div>
      </div>
    </div>
  );
}
