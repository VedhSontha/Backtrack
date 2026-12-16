"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Check, ChevronDown, Trash2 } from "lucide-react";
import { addTopics, deleteTopic, reorderTopics, setTopicStatus, updateTopic } from "@/app/app/subjects/actions";
import type { TopicRow } from "@/lib/db/types";
import type { Mastery } from "@/lib/graph/types";
import type { TopicStatus } from "@/lib/progress";
import { pulse } from "@/components/ui/motion-client";

const NEXT: Record<TopicStatus, TopicStatus> = { not_started: "in_progress", in_progress: "done", done: "not_started" };
const LABEL: Record<TopicStatus, string> = { not_started: "Not started", in_progress: "In progress", done: "Done" };
const MASTERY_LABEL: Record<Mastery, string> = { untested: "Not tested", green: "Understood", amber: "Shaky", gap: "Gap" };

type Op =
  | { type: "status"; id: string; status: TopicStatus }
  | { type: "delete"; id: string }
  | { type: "add"; topic: TopicRow }
  | { type: "order"; ids: string[] };

function reduce(list: TopicRow[], op: Op): TopicRow[] {
  switch (op.type) {
    case "status":
      return list.map((t) => (t.id === op.id ? { ...t, status: op.status } : t));
    case "delete":
      return list.filter((t) => t.id !== op.id);
    case "add":
      return [...list, op.topic];
    case "order":
      return op.ids.map((id) => list.find((t) => t.id === id)!).filter(Boolean);
  }
}

export function TopicList({ subjectId, topics, mastery }: { subjectId: string; topics: TopicRow[]; mastery: Record<string, Mastery> }) {
  const [list, apply] = useOptimistic(topics, reduce);
  const [, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function run(op: Op, call: () => Promise<{ error?: string }>) {
    setError(null);
    start(async () => {
      apply(op);
      const r = await call();
      if (r.error) setError(r.error);
    });
  }

  function add() {
    const titles = draft.split("\n").map((s) => s.trim()).filter(Boolean);
    if (!titles.length) return;
    setDraft("");
    const temp: TopicRow = { id: `tmp-${Date.now()}`, subject_id: subjectId, title: titles[0], status: "not_started", position: list.length, notes: "", node_id: null };
    run({ type: "add", topic: temp }, () => addTopics(subjectId, titles));
    inputRef.current?.focus();
  }

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const ids = list.map((t) => t.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run({ type: "order", ids }, () => reorderTopics(subjectId, ids));
  }

  return (
    <div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label htmlFor="new-topic" className="sr-only">New topic</label>
        <input
          id="new-topic"
          ref={inputRef}
          className="field"
          placeholder="Add a topic, e.g. Chain rule"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={160}
        />
        <button className="btn btn-soft shrink-0" disabled={!draft.trim()}>Add</button>
      </form>
      {error && <p role="alert" className="mt-2 text-[#8a2443] font-semibold">{error}</p>}

      {list.length === 0 ? (
        <p className="mt-6 text-muted">No topics yet. Add them above, or build a map from your notes and Backtrack will suggest them.</p>
      ) : (
        <ul className="mt-4 grid gap-2" aria-label="Topics">
          {list.map((t, i) => {
            const m = t.node_id ? mastery[t.node_id] : undefined;
            const isOpen = open === t.id;
            return (
              <li key={t.id} className="card px-3 py-2">
                <div className="flex items-center gap-2">
                  <button
                    className={`grid place-items-center size-11 shrink-0 rounded-full border-2 transition-colors ${t.status === "done" ? "bg-m-green border-m-green text-white" : "border-line hover:border-ink"}`}
                    aria-label={t.status === "done" ? `Mark ${t.title} as not done` : `Mark ${t.title} as done`}
                    aria-pressed={t.status === "done"}
                    onClick={(e) => {
                      const s: TopicStatus = t.status === "done" ? "not_started" : "done";
                      if (s === "done") pulse(e.currentTarget);
                      run({ type: "status", id: t.id, status: s }, () => setTopicStatus(t.id, subjectId, s));
                    }}
                  >
                    <Check size={20} strokeWidth={3} className="pop-icon" aria-hidden />
                  </button>
                  <span className={`flex-1 min-w-0 font-semibold ${t.status === "done" ? "line-through text-muted" : ""}`}>{t.title}</span>
                  {m && (
                    <span className="chip hidden sm:inline-flex" title="From your map">
                      <span className="dot" style={{ background: `var(--m-${m})` }} aria-hidden /> {MASTERY_LABEL[m]}
                    </span>
                  )}
                  <button
                    className="chip min-h-11"
                    onClick={() => {
                      const s = NEXT[t.status];
                      run({ type: "status", id: t.id, status: s }, () => setTopicStatus(t.id, subjectId, s));
                    }}
                    aria-label={`Status: ${LABEL[t.status]}. Change status`}
                  >
                    {LABEL[t.status]}
                  </button>
                  <button className="grid place-items-center size-11 rounded-full hover:bg-paper-2" aria-expanded={isOpen} aria-label={`More for ${t.title}`} onClick={() => setOpen(isOpen ? null : t.id)}>
                    <ChevronDown size={18} className={isOpen ? "rotate-180 transition-transform" : "transition-transform"} aria-hidden />
                  </button>
                </div>
                {isOpen && (
                  <div className="mt-2 grid gap-2 pl-13">
                    <label className="grid gap-1 text-sm font-semibold">
                      Notes
                      <textarea
                        className="field font-normal"
                        defaultValue={t.notes}
                        onBlur={(e) => e.target.value !== t.notes && run({ type: "status", id: t.id, status: t.status }, () => updateTopic(t.id, subjectId, { notes: e.target.value }))}
                      />
                    </label>
                    <div className="flex gap-1">
                      <button className="btn btn-soft btn-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp size={16} aria-hidden /></button>
                      <button className="btn btn-soft btn-sm" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="Move down"><ArrowDown size={16} aria-hidden /></button>
                      <button className="btn btn-soft btn-sm ml-auto text-[#8a2443]" onClick={() => run({ type: "delete", id: t.id }, () => deleteTopic(t.id, subjectId))}>
                        <Trash2 size={16} aria-hidden /> Delete
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
