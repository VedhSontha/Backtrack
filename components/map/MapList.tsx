"use client";

import { useMemo } from "react";
import type { Graph, Mastery } from "@/lib/graph/types";
import { depths } from "@/lib/graph/dag";
import { MASTERY_LABEL } from "@/lib/mastery";

/** Accessible 2D version of the map: concepts grouped by level, foundations first. */
export function MapList({ graph, mastery, selectedId, highlight, onSelect }: { graph: Graph; mastery: Record<string, Mastery>; selectedId?: string | null; highlight?: string[] | null; onSelect: (id: string) => void }) {
  const levels = useMemo(() => {
    const d = depths(graph);
    const max = Math.max(0, ...Object.values(d));
    return Array.from({ length: max + 1 }, (_, i) => graph.nodes.filter((n) => d[n.id] === i));
  }, [graph]);
  const hi = highlight?.length ? new Set(highlight) : null;

  return (
    <div className="grid gap-5">
      {levels.map((nodes, i) => (
        <section key={i} aria-labelledby={`lvl-${i}`}>
          <h3 id={`lvl-${i}`} className="text-sm font-semibold text-muted mb-2">
            {i === 0 ? "Foundations" : `Level ${i}`}
          </h3>
          <ul className="flex flex-wrap gap-2">
            {nodes.map((n) => {
              const m = mastery[n.id] ?? "untested";
              // Off the highlighted path: quieter, but the name stays readable (muted text, not a faded button).
              const quiet = hi && !hi.has(n.id) && selectedId !== n.id;
              return (
                <li key={n.id}>
                  <button
                    onClick={() => onSelect(n.id)}
                    aria-pressed={selectedId === n.id}
                    className={`chip min-h-11 px-4 text-[0.95rem] ${selectedId === n.id ? "ring-3 ring-ink" : ""} ${quiet ? "bg-transparent text-muted font-semibold ring-1 ring-line" : ""} ${n.fromNotes ? "" : "border-dashed"}`}
                  >
                    <span className={`dot ${quiet ? "opacity-50" : ""}`} style={{ background: `var(--m-${m})` }} aria-hidden />
                    {n.name}
                    <span className="sr-only">, {MASTERY_LABEL[m]}{n.fromNotes ? "" : ", not in your notes"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
