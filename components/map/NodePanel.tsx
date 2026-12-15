"use client";

import Link from "next/link";
import { BookOpen, Megaphone, Search, ShieldAlert, X } from "lucide-react";
import type { Graph, Mastery } from "@/lib/graph/types";
import { prerequisitesOf } from "@/lib/graph/dag";
import { dependentsOf } from "@/lib/graph/unlock";
import { MASTERY_LABEL } from "@/lib/mastery";

export function NodePanel({ mapId, graph, nodeId, mastery, onSelect, onClose }: { mapId: string; graph: Graph; nodeId: string; mastery: Record<string, Mastery>; onSelect: (id: string) => void; onClose: () => void }) {
  const node = graph.nodes.find((n) => n.id === nodeId);
  if (!node) return null;
  const m = mastery[node.id] ?? "untested";
  const pre = prerequisitesOf(graph, node.id);
  const deps = dependentsOf(graph, node.id);
  const name = (id: string) => graph.nodes.find((n) => n.id === id)?.name ?? id;
  const q = `?node=${encodeURIComponent(node.id)}`;

  return (
    <aside className="card p-5 grid gap-4 content-start" aria-labelledby="node-h">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <span className="chip"><span className="dot" style={{ background: `var(--m-${m})` }} aria-hidden /> {MASTERY_LABEL[m]}</span>
          <h2 id="node-h" className="mt-2 text-2xl font-extrabold">{node.name}</h2>
        </div>
        <button className="grid place-items-center size-11 rounded-full hover:bg-paper-2" onClick={onClose} aria-label="Close concept"><X size={20} aria-hidden /></button>
      </div>
      <p>{node.summary}</p>
      <p className="text-sm text-muted">
        {node.fromNotes && node.pages.length ? `From your notes · p. ${node.pages.join(", ")}` : "Not explained in your notes: your notes assume you already know this."}
      </p>

      <div className="grid gap-2">
        <Link href={`/app/map/${mapId}/rootcause${q}`} className="btn btn-primary"><Search size={18} aria-hidden /> Why am I stuck on this?</Link>
        <div className="grid grid-cols-3 gap-2">
          <Link href={`/app/map/${mapId}/lesson${q}`} className="btn btn-soft btn-sm flex-col h-auto py-2"><BookOpen size={18} aria-hidden /> Learn</Link>
          <Link href={`/app/map/${mapId}/teachback${q}`} className="btn btn-soft btn-sm flex-col h-auto py-2"><Megaphone size={18} aria-hidden /> Teach back</Link>
          <Link href={`/app/map/${mapId}/flaw${q}`} className="btn btn-soft btn-sm flex-col h-auto py-2"><ShieldAlert size={18} aria-hidden /> Find the flaw</Link>
        </div>
      </div>

      {pre.length > 0 && (
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted">You need first</h3>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {pre.map((id) => (
              <li key={id}>
                <button className="chip min-h-9" onClick={() => onSelect(id)}>
                  <span className="dot" style={{ background: `var(--m-${mastery[id] ?? "untested"})` }} aria-hidden /> {name(id)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {deps.length > 0 && (
        <p className="text-sm text-muted">
          <strong className="text-ink">{deps.length}</strong> {deps.length === 1 ? "concept builds" : "concepts build"} on this.
        </p>
      )}
    </aside>
  );
}
