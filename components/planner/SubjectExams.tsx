"use client";

import { useRef, useTransition } from "react";
import { CalendarPlus, Trash2 } from "lucide-react";
import { deleteEvent } from "@/app/app/planner/actions";
import type { EventRow } from "@/lib/db/types";
import { Countdown, LocalDay } from "./Countdown";
import { EventDialog, type EventDialogHandle } from "./EventDialog";

export function SubjectExams({ subjectId, events, subjectName = "" }: { subjectId: string; events: EventRow[]; subjectName?: string }) {
  const dlg = useRef<EventDialogHandle>(null);
  const [, start] = useTransition();
  return (
    <div>
      {events.length === 0 ? (
        <p className="text-muted">No exams or quizzes yet. Add one and Backtrack will count down to it.</p>
      ) : (
        <ul className="grid gap-2">
          {events.map((e) => (
            <li key={e.id} className="flex items-center gap-3 rounded-2xl bg-paper-2 px-4 py-2.5">
              <span className="chip capitalize bg-card">{e.kind}</span>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold truncate">{e.title}</span>
                <span className="block text-sm text-muted"><LocalDay iso={e.starts_at} /></span>
              </span>
              <Countdown iso={e.starts_at} className="font-display font-extrabold whitespace-nowrap" />
              <button className="grid place-items-center size-10 rounded-full hover:bg-card" aria-label={`Delete ${e.title}`} onClick={() => start(async () => { await deleteEvent(e.id, subjectId); })}>
                <Trash2 size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button className="btn btn-soft btn-sm mt-3" onClick={() => dlg.current?.open({ subjectId })}>
        <CalendarPlus size={16} aria-hidden /> Add exam or quiz
      </button>
      <EventDialog ref={dlg} subjects={[{ id: subjectId, name: subjectName || "This subject" }]} />
    </div>
  );
}
