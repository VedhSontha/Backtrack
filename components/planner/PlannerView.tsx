"use client";

import { useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { Check, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { deleteTodo, toggleTodo } from "@/app/app/planner/actions";
import { monthGrid, sameDay, toDateKey } from "@/lib/planner";
import type { EventRow, TodoRow } from "@/lib/db/types";
import { Countdown, formatDay, LocalDay } from "./Countdown";
import { EventDialog, type EventDialogHandle } from "./EventDialog";
import { pulse } from "@/components/ui/motion-client";

type Subject = { id: string; name: string; color: string };
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const KIND_STYLE: Record<string, string> = {
  exam: "bg-m-gap text-white",
  quiz: "bg-mint text-ink",
  deadline: "bg-ink text-paper",
};

export function PlannerView({ subjects, events, todos }: { subjects: Subject[]; events: EventRow[]; todos: TodoRow[] }) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [selected, setSelected] = useState<string | null>(null);
  const dlg = useRef<EventDialogHandle>(null);
  const [items, apply] = useOptimistic(todos, (list: TodoRow[], op: { id: string; done?: boolean; remove?: boolean }) =>
    op.remove ? list.filter((t) => t.id !== op.id) : list.map((t) => (t.id === op.id ? { ...t, done: Boolean(op.done) } : t)),
  );
  const [, start] = useTransition();

  const grid = useMemo(() => monthGrid(cursor.y, cursor.m, 1), [cursor]);
  const color = (id: string | null) => subjects.find((s) => s.id === id)?.color ?? "var(--muted)";
  const subjectName = (id: string | null) => subjects.find((s) => s.id === id)?.name;
  const eventsOn = (d: Date) => events.filter((e) => sameDay(new Date(e.starts_at), d));
  const todosOn = (key: string) => items.filter((t) => t.due_date === key && !t.done);
  const monthLabel = new Date(cursor.y, cursor.m, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const today = new Date();

  const visibleTodos = selected ? items.filter((t) => t.due_date === selected) : items;
  const upcoming = events.filter((e) => new Date(e.starts_at) >= new Date(today.getFullYear(), today.getMonth(), today.getDate()));

  function shift(n: number) {
    setCursor(({ y, m }) => {
      const d = new Date(y, m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[1.4fr_1fr]">
      <section aria-labelledby="cal-h" className="card p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="cal-h" className="text-2xl font-extrabold flex-1 basis-[9.5rem]" aria-live="polite">{monthLabel}</h2>
          <div className="flex items-center gap-2 ml-auto">
            <button className="grid place-items-center size-11 shrink-0 rounded-full hover:bg-paper-2" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft aria-hidden /></button>
            <button className="btn btn-soft btn-sm" onClick={() => setCursor({ y: today.getFullYear(), m: today.getMonth() })}>Today</button>
            <button className="grid place-items-center size-11 shrink-0 rounded-full hover:bg-paper-2" onClick={() => shift(1)} aria-label="Next month"><ChevronRight aria-hidden /></button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-7 text-center text-xs font-bold text-muted" aria-hidden>
          {WEEKDAYS.map((d) => <div key={d} className="py-1">{d}</div>)}
        </div>
        <div role="grid" aria-label={monthLabel} className="grid gap-1">
          {grid.map((row, r) => (
            <div role="row" key={r} className="grid grid-cols-7 gap-1">
              {row.map((d) => {
                const key = toDateKey(d);
                const evs = eventsOn(d);
                const tds = todosOn(key);
                const inMonth = d.getMonth() === cursor.m;
                const isToday = sameDay(d, today);
                const isSel = selected === key;
                const label = `${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}${evs.length ? `, ${evs.map((e) => `${e.kind} ${e.title}`).join(", ")}` : ""}${tds.length ? `, ${tds.length} to-do` : ""}`;
                return (
                  <button
                    role="gridcell"
                    key={key}
                    aria-label={label}
                    aria-selected={isSel}
                    onClick={() => setSelected(isSel ? null : key)}
                    onDoubleClick={() => dlg.current?.open({ date: key })}
                    className={`relative min-h-16 sm:min-h-22 rounded-xl p-1.5 text-left align-top transition-colors ${inMonth ? "bg-paper" : "bg-transparent text-muted/60"} ${isSel ? "ring-3 ring-ink" : "hover:bg-paper-2"}`}
                  >
                    <span className={`grid place-items-center size-7 rounded-full text-sm font-bold ${isToday ? "bg-mint text-ink" : ""}`}>{d.getDate()}</span>
                    <span className="mt-0.5 grid gap-0.5">
                      {evs.slice(0, 2).map((e) => (
                        <span key={e.id} className={`truncate rounded-md px-1 text-[11px] font-bold leading-5 ${KIND_STYLE[e.kind]}`}>{e.title}</span>
                      ))}
                      {evs.length > 2 && <span className="text-[11px] font-bold text-muted">+{evs.length - 2} more</span>}
                      {tds.length > 0 && <span className="flex gap-0.5" aria-hidden>{tds.slice(0, 4).map((t) => <span key={t.id} className="size-1.5 rounded-full" style={{ background: color(t.subject_id) }} />)}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-sm text-muted">
          <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-m-gap" aria-hidden /> Exam</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-mint" aria-hidden /> Quiz</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-ink" aria-hidden /> Deadline</span>
          <span className="ml-auto">Tip: double-click a day to add something.</span>
        </div>
      </section>

      <div className="grid gap-6 content-start">
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={() => dlg.current?.open({ date: selected ?? undefined, mode: "event" })}><Plus size={18} aria-hidden /> Exam or quiz</button>
          <button className="btn btn-ghost flex-1" onClick={() => dlg.current?.open({ date: selected ?? undefined, mode: "todo" })}><Plus size={18} aria-hidden /> To-do</button>
        </div>

        <section aria-labelledby="up-h" className="card p-5">
          <h2 id="up-h" className="text-xl font-extrabold mb-3">Coming up</h2>
          {upcoming.length === 0 ? (
            <p className="text-muted">Nothing scheduled. Add your next exam so you know how long you have.</p>
          ) : (
            <ul className="grid gap-2">
              {upcoming.slice(0, 6).map((e) => (
                <li key={e.id} className="flex items-center gap-3">
                  <span className="w-1.5 self-stretch rounded-full" style={{ background: color(e.subject_id) }} aria-hidden />
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold truncate">{e.title}</span>
                    <span className="block text-sm text-muted capitalize">{e.kind}{subjectName(e.subject_id) ? ` · ${subjectName(e.subject_id)}` : ""} · <LocalDay iso={e.starts_at} /></span>
                  </span>
                  <Countdown iso={e.starts_at} className="font-display font-extrabold whitespace-nowrap" />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="todo-h" className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 id="todo-h" className="text-xl font-extrabold">{selected ? `To-dos for ${formatDay(selected + "T12:00")}` : "To-dos"}</h2>
            {selected && <button className="chip min-h-11" onClick={() => setSelected(null)}>Show all</button>}
          </div>
          {visibleTodos.length === 0 ? (
            <p className="text-muted">Nothing to do here. Nice.</p>
          ) : (
            <ul className="grid gap-1.5">
              {visibleTodos.map((t) => (
                <li key={t.id} className="flex items-center gap-2">
                  <button
                    className={`grid place-items-center size-11 shrink-0 rounded-full border-2 ${t.done ? "bg-m-green border-m-green text-white" : "border-line hover:border-ink"}`}
                    aria-label={t.done ? `Mark ${t.title} as not done` : `Mark ${t.title} as done`}
                    aria-pressed={t.done}
                    onClick={(e) => {
                      if (!t.done) pulse(e.currentTarget);
                      start(async () => { apply({ id: t.id, done: !t.done }); await toggleTodo(t.id, !t.done); });
                    }}
                  >
                    <Check size={18} strokeWidth={3} className="pop-icon" aria-hidden />
                  </button>
                  <span className="flex-1 min-w-0">
                    <span className={`block font-semibold truncate ${t.done ? "line-through text-muted" : ""}`}>{t.title}</span>
                    <span className="block text-xs text-muted">
                      {subjectName(t.subject_id) ?? "General"}
                      {t.due_date ? ` · due ${formatDay(t.due_date + "T12:00")}` : ""}
                    </span>
                  </span>
                  <button className="grid place-items-center size-11 rounded-full hover:bg-paper-2" aria-label={`Delete ${t.title}`} onClick={() => start(async () => { apply({ id: t.id, remove: true }); await deleteTodo(t.id); })}>
                    <Trash2 size={16} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <EventDialog ref={dlg} subjects={subjects} />
    </div>
  );
}
