"use client";

import { useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Boxes, List, Maximize2, Sparkles, X } from "lucide-react";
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
  const handle = useRef<Map3DHandle>(null);
  const autoList = useSyncExternalStore(subscribe, prefersList, () => false);
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches, () => false);
  const crowded = useMemo(() => levelsOf(graph.nodes, graph.links).widest >= 4, [graph]);
  const [view, setView] = useState<"3d" | "list" | null>(null);
  const mode = view ?? (autoList || startsAsList({ crowded, narrow }) ? "list" : "3d");
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [after, setAfter] = useState(false);
  const [toast, setToast] = useState(isNew && missingTopicIds.length > 0);
  const [, start] = useTransition();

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

  function select(id: string) {
    setSelected(id);
    handle.current?.flyTo(id);
  }

  function search(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;
    const hit = graph.nodes.find((n) => n.name.toLowerCase() === q) ?? graph.nodes.find((n) => n.name.toLowerCase().includes(q));
    if (hit) select(hit.id);
  }

  return (
    <div className="grid gap-4">
      {toast && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-mint px-4 py-3" role="status">
          <Sparkles size={18} aria-hidden />
          <p className="flex-1 font-semibold">Your map has {graph.nodes.length} concepts. Add the {missingTopicIds.length} new ones to your topic checklist?</p>
          <button
            className="btn btn-soft btn-sm bg-card"
            onClick={() =>
              start(async () => {
                await addTopics(subjectId, missingTopicIds.map(name), missingTopicIds);
                setToast(false);
                router.refresh();
              })
            }
          >
            Add as topics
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

      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={search} className="flex gap-2 flex-1 min-w-60" role="search">
          <label htmlFor="map-search" className="sr-only">Find a concept</label>
          <input id="map-search" list="map-concepts" className="field" placeholder="Find a concept" value={query} onChange={(e) => setQuery(e.target.value)} />
          <datalist id="map-concepts">{graph.nodes.map((n) => <option key={n.id} value={n.name} />)}</datalist>
          <button className="btn btn-soft">Find</button>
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
        {mode === "3d" && <button className="grid place-items-center size-11 rounded-full bg-paper-2" onClick={() => handle.current?.fit()} aria-label="Show the whole map"><Maximize2 size={18} aria-hidden /></button>}
      </div>

      {/* The concept panel sits beside the map from 1280 px; below that it opens as a sheet, so the map keeps the full width. */}
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {mode === "3d" ? (
            <>
              <Map3D handleRef={handle} nodes={graph.nodes} links={graph.links} mastery={shownMastery} selectedId={selected} highlight={highlight} onSelect={select} />
              <p className="mt-2 text-sm text-muted">Drag to turn, pinch or scroll to zoom, tap a concept to open it. The note in the corner shows where the foundations are.</p>
            </>
          ) : (
            <div className="card p-5">
              <MapList graph={graph} mastery={shownMastery} selectedId={selected} highlight={highlight} onSelect={setSelected} />
            </div>
          )}
          <div className="mt-3"><Legend /></div>
        </div>
        {selected ? (
          <NodePanel mapId={mapId} graph={graph} nodeId={selected} mastery={shownMastery} note={panelNote} onSelect={select} onClose={() => setSelected(null)} />
        ) : (
          <aside className="card p-5 content-start gap-2 hidden xl:grid">
            <h2 className="text-xl font-extrabold">Pick a concept</h2>
            <p className="text-muted">Click any concept to see what it needs first, then let Backtrack find out why it isn&apos;t clicking.</p>
          </aside>
        )}
      </div>
    </div>
  );
}
