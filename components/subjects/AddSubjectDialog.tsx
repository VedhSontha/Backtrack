"use client";

import { useActionState, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { createSubject } from "@/app/app/subjects/actions";
import { SUBJECT_COLORS, SUBJECT_ICONS, type ActionResult } from "@/lib/db/types";
import { SubjectIcon } from "./SubjectIcon";

export function AddSubjectButton({ primary = false }: { primary?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [color, setColor] = useState<string>(SUBJECT_COLORS[0]);
  const [icon, setIcon] = useState<string>("book");
  const [state, action, pending] = useActionState<ActionResult, FormData>(createSubject, {});

  return (
    <>
      <button className={`btn ${primary ? "btn-primary" : "btn-ghost"}`} onClick={() => ref.current?.showModal()}>
        <Plus size={18} aria-hidden /> Add subject
      </button>
      <dialog ref={ref} className="sheet" aria-labelledby="add-subject-title">
        <form action={action} className="p-6 grid gap-5">
          <div className="flex items-center justify-between">
            <h2 id="add-subject-title" className="text-2xl font-extrabold">New subject</h2>
            <button type="button" className="grid place-items-center size-11 rounded-full hover:bg-paper-2" onClick={() => ref.current?.close()} aria-label="Close">
              <X size={20} aria-hidden />
            </button>
          </div>
          <label className="grid gap-1.5 font-semibold">
            Name
            <input name="name" className="field font-normal" placeholder="e.g. Calculus" maxLength={80} required autoFocus />
          </label>
          <fieldset className="grid gap-2">
            <legend className="font-semibold mb-1.5">Colour</legend>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLORS.map((c) => (
                <label key={c} className="relative grid place-items-center size-11 cursor-pointer">
                  <input type="radio" name="color" value={c} checked={color === c} onChange={() => setColor(c)} className="peer sr-only" aria-label={`Colour ${c}`} />
                  <span className="size-9 rounded-full ring-offset-2 ring-offset-card peer-checked:ring-3 peer-checked:ring-ink peer-focus-visible:outline-3 peer-focus-visible:outline-[#5b61f0]" style={{ background: c }} />
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="grid gap-2">
            <legend className="font-semibold mb-1.5">Icon</legend>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_ICONS.map((i) => (
                <label key={i} className="cursor-pointer">
                  <input type="radio" name="icon" value={i} checked={icon === i} onChange={() => setIcon(i)} className="peer sr-only" aria-label={i} />
                  <span className="grid place-items-center size-11 rounded-2xl bg-paper-2 peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-3 peer-focus-visible:outline-[#5b61f0]">
                    <SubjectIcon icon={i} />
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {state.error && <p role="alert" className="text-[#8a2443] font-semibold">{state.error}</p>}
          <button className="btn btn-primary" disabled={pending}>
            {pending ? "Saving…" : "Create subject"}
          </button>
        </form>
      </dialog>
    </>
  );
}
