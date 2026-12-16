"use client";

import { forwardRef, useImperativeHandle, useRef, useState, useTransition } from "react";
import { X } from "lucide-react";
import { createEvent, createTodo } from "@/app/app/planner/actions";
import type { EventKind } from "@/lib/planner";
import { Segmented } from "@/components/ui/Segmented";

export type EventDialogHandle = { open: (opts?: { date?: string; mode?: "event" | "todo"; subjectId?: string | null }) => void };

type Subject = { id: string; name: string };

export const EventDialog = forwardRef<EventDialogHandle, { subjects: Subject[] }>(function EventDialog({ subjects }, ref) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<"event" | "todo">("event");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<EventKind>("exam");
  const [subjectId, setSubjectId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useImperativeHandle(ref, () => ({
    open: (opts) => {
      setMode(opts?.mode ?? "event");
      setDate(opts?.date ?? new Date().toISOString().slice(0, 10));
      setSubjectId(opts?.subjectId ?? "");
      setTitle("");
      setError(null);
      dlg.current?.showModal();
    },
  }));

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r =
        mode === "event"
          ? await createEvent({ title, kind, startsAt: `${date}T${time || "09:00"}`, subjectId: subjectId || null })
          : await createTodo({ title, dueDate: date || null, subjectId: subjectId || null });
      if (r.error) setError(r.error);
      else dlg.current?.close();
    });
  }

  return (
    <dialog ref={dlg} className="sheet" aria-labelledby="ev-title">
      <form onSubmit={save} className="p-6 grid gap-4">
        <div className="flex items-center justify-between">
          <h2 id="ev-title" className="text-2xl font-extrabold">{mode === "event" ? "Add exam or quiz" : "Add a to-do"}</h2>
          <button type="button" className="grid place-items-center size-11 rounded-full hover:bg-paper-2" onClick={() => dlg.current?.close()} aria-label="Close">
            <X size={20} aria-hidden />
          </button>
        </div>
        <Segmented
          tabs
          label="What to add"
          options={[
            { value: "event", label: "Exam / quiz" },
            { value: "todo", label: "To-do" },
          ]}
          value={mode}
          onChange={setMode}
          className="gap-1 p-1 rounded-xl bg-paper-2 w-fit"
          itemClass="min-h-11 px-4 rounded-lg font-bold text-sm"
          activeClass="bg-card text-ink shadow-[0_1px_2px_#2a1f1a1f] ring-1 ring-ink/10"
          idleClass="text-ink-2"
          indicatorClass="bg-card shadow-[0_1px_2px_#2a1f1a1f] ring-1 ring-ink/10"
        />
        <label className="grid gap-1.5 font-semibold">
          {mode === "event" ? "Name" : "What do you need to do?"}
          <input className="field font-normal" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={mode === "event" ? "Calculus mid-term" : "Revise chain rule"} required autoFocus />
        </label>
        {mode === "event" && (
          <fieldset className="flex flex-wrap gap-2">
            <legend className="font-semibold mb-1.5">Type</legend>
            {(["exam", "quiz", "deadline"] as const).map((k) => (
              <label key={k} className="cursor-pointer">
                <input type="radio" name="kind" className="peer sr-only" checked={kind === k} onChange={() => setKind(k)} />
                <span className="chip min-h-10 px-4 capitalize peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-3 peer-focus-visible:outline-[#5b61f0]">{k}</span>
              </label>
            ))}
          </fieldset>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1.5 font-semibold">
            {mode === "event" ? "Date" : "Due (optional)"}
            <input type="date" className="field font-normal" value={date} onChange={(e) => setDate(e.target.value)} required={mode === "event"} />
          </label>
          {mode === "event" && (
            <label className="grid gap-1.5 font-semibold">
              Time
              <input type="time" className="field font-normal" value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
          )}
        </div>
        <label className="grid gap-1.5 font-semibold">
          Subject (optional)
          <select className="field font-normal" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">None</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </label>
        {error && <p role="alert" className="text-[#8a2443] font-semibold">{error}</p>}
        <button className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : mode === "event" ? "Add to calendar" : "Add to-do"}</button>
      </form>
    </dialog>
  );
});
