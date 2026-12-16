"use client";

import { useRef, useState, useTransition } from "react";
import { MoreHorizontal, Pencil, Trash2, X } from "lucide-react";
import { deleteSubject, renameSubject } from "@/app/app/subjects/actions";
import { HoldButton } from "@/components/ui/HoldButton";

export function SubjectMenu({ subjectId, name }: { subjectId: string; name: string; published?: boolean; hasMap?: boolean }) {
  const renameRef = useRef<HTMLDialogElement>(null);
  const deleteRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="relative">
      <button className="grid place-items-center size-11 rounded-full hover:bg-paper-2" aria-label="Subject options" aria-expanded={open} onClick={() => setOpen(!open)}>
        <MoreHorizontal size={22} aria-hidden />
      </button>
      {open && (
        <div className="menu-pop absolute right-0 top-12 z-20 card p-1.5 grid min-w-44" role="menu" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          <button role="menuitem" className="flex items-center gap-2 min-h-11 px-3 rounded-xl hover:bg-paper-2 font-semibold text-left" onClick={() => { setOpen(false); renameRef.current?.showModal(); }}>
            <Pencil size={16} aria-hidden /> Rename
          </button>
          <button role="menuitem" className="flex items-center gap-2 min-h-11 px-3 rounded-xl hover:bg-paper-2 font-semibold text-left text-[#8a2443]" onClick={() => { setOpen(false); deleteRef.current?.showModal(); }}>
            <Trash2 size={16} aria-hidden /> Delete subject
          </button>
        </div>
      )}

      <dialog ref={renameRef} className="sheet" aria-labelledby="rename-h">
        <form
          className="p-6 grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await renameSubject(subjectId, value);
              if (r.error) setError(r.error);
              else renameRef.current?.close();
            });
          }}
        >
          <div className="flex items-center justify-between">
            <h2 id="rename-h" className="text-2xl font-extrabold">Rename subject</h2>
            <button type="button" className="grid place-items-center size-11 rounded-full hover:bg-paper-2" onClick={() => renameRef.current?.close()} aria-label="Close"><X size={20} aria-hidden /></button>
          </div>
          <label className="grid gap-1.5 font-semibold">
            Name
            <input className="field font-normal" value={value} onChange={(e) => setValue(e.target.value)} maxLength={80} required />
          </label>
          {error && <p role="alert" className="text-[#8a2443] font-semibold">{error}</p>}
          <button className="btn btn-primary" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        </form>
      </dialog>

      <dialog ref={deleteRef} className="sheet" aria-labelledby="del-h">
        <div className="p-6 grid gap-4">
          <h2 id="del-h" className="text-2xl font-extrabold">Delete {name}?</h2>
          <p className="text-muted">This removes its topics, materials, map and progress. It can&apos;t be undone.</p>
          <div className="flex gap-2 justify-end">
            <button className="btn btn-ghost" onClick={() => deleteRef.current?.close()}>Keep it</button>
            <HoldButton className="btn bg-m-gap text-white" disabled={pending} onConfirm={() => start(() => deleteSubject(subjectId))}>
              {pending ? "Deleting…" : "Hold to delete"}
            </HoldButton>
          </div>
        </div>
      </dialog>
    </div>
  );
}
