"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check } from "lucide-react";
import { createTodo, toggleTodo } from "@/app/app/planner/actions";
import type { TodoRow } from "@/lib/db/types";
import { formatDay } from "@/components/planner/Countdown";

export function TodayTodos({ todos, subjects }: { todos: TodoRow[]; subjects: { id: string; name: string; color: string }[] }) {
  const [list, apply] = useOptimistic(todos, (l: TodoRow[], id: string) => l.filter((t) => t.id !== id));
  const [draft, setDraft] = useState("");
  const [pending, start] = useTransition();
  const sub = (id: string | null) => subjects.find((s) => s.id === id);

  return (
    <div className="mt-3">
      {list.length === 0 ? (
        <p className="text-muted">All clear. Add the next thing you want to get done.</p>
      ) : (
        <ul className="grid gap-1.5">
          {list.map((t) => (
            <li key={t.id} className="flex items-center gap-2">
              <button
                className="group grid place-items-center size-11 shrink-0 rounded-full border-2 border-line hover:border-m-green"
                aria-label={`Mark ${t.title} as done`}
                onClick={() => start(async () => { apply(t.id); await toggleTodo(t.id, true); })}
              >
                <Check size={18} strokeWidth={3} className="opacity-0 group-hover:opacity-60 text-m-green" aria-hidden />
              </button>
              <span className="w-1.5 h-6 rounded-full" style={{ background: sub(t.subject_id)?.color ?? "var(--line)" }} aria-hidden />
              <span className="flex-1 min-w-0 font-semibold truncate">{t.title}</span>
              {t.due_date && <span className="text-sm text-muted whitespace-nowrap">{formatDay(t.due_date + "T12:00")}</span>}
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const title = draft.trim();
          if (!title) return;
          setDraft("");
          start(async () => { await createTodo({ title, dueDate: null, subjectId: null }); });
        }}
      >
        <label htmlFor="quick-todo" className="sr-only">Quick to-do</label>
        <input id="quick-todo" className="field" placeholder="Add a to-do" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={200} />
        <button className="btn btn-soft shrink-0" disabled={pending || !draft.trim()}>Add</button>
      </form>
    </div>
  );
}
