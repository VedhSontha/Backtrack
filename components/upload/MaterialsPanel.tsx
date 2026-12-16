"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ClipboardPaste, FileText, Network, Trash2, Upload } from "lucide-react";
import { deleteMaterial, saveMaterial } from "@/app/app/subjects/materials";
import type { MaterialRow } from "@/lib/db/types";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { buildFill } from "@/lib/motion";

const BUILD_STEPS = ["Reading your notes", "Finding the concepts", "Linking what comes first", "Growing the map"];

export function MaterialsPanel({ subjectId, materials, hasMap }: { subjectId: string; materials: MaterialRow[]; hasMap: boolean; topicTitles: string[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const pasteRef = useRef<HTMLDialogElement>(null);
  const [drag, setDrag] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [building, setBuilding] = useState<{ step: number; done: boolean } | null>(null);
  const [paste, setPaste] = useState({ title: "", text: "" });
  const [pending, start] = useTransition();

  async function handleFiles(files: FileList | File[]) {
    setError(null);
    const list = [...files].filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    if (!list.length) {
      setError("Drop a PDF, or paste your notes as text.");
      return;
    }
    const { extractPdfPages } = await import("@/lib/pdf/extract");
    for (const file of list) {
      if (file.size > 25 * 1024 * 1024) {
        setError(`${file.name} is over 25 MB. Try a smaller chapter.`);
        continue;
      }
      try {
        setStatus(`Reading ${file.name}…`);
        const pages = await extractPdfPages(file, (n, t) => setStatus(`Reading ${file.name}: page ${n} of ${t}`));
        let storagePath: string | null = null;
        try {
          const sb = createBrowserSupabase();
          const { data } = await sb.auth.getUser();
          if (data.user) {
            const path = `${data.user.id}/${subjectId}/${Date.now()}-${file.name.replace(/[^\w.-]+/g, "_")}`;
            const up = await sb.storage.from("materials").upload(path, file, { contentType: "application/pdf" });
            if (!up.error) storagePath = path;
          }
        } catch {
          /* storing the original file is optional */
        }
        const r = await saveMaterial({ subjectId, filename: file.name, pages, storagePath });
        if (r.error) setError(r.error);
        else if (r.truncated) setStatus(`${file.name} is long, so Backtrack used the first part of it.`);
      } catch {
        setError(`Couldn't read ${file.name}. Is it a normal (not password-protected) PDF?`);
      }
    }
    setStatus((s) => (s?.startsWith("Reading") ? null : s));
    router.refresh();
  }

  function savePaste(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await saveMaterial({ subjectId, filename: paste.title.trim() || "Pasted notes", pages: [paste.text] });
      if (r.error) setError(r.error);
      else {
        setPaste({ title: "", text: "" });
        pasteRef.current?.close();
        router.refresh();
      }
    });
  }

  async function build() {
    setError(null);
    setBuilding({ step: 0, done: false });
    // The request is one call; advance the visible steps on a timer so the wait feels alive.
    const last = BUILD_STEPS.length - 1;
    const timer = setInterval(() => setBuilding((b) => (b && !b.done ? { ...b, step: Math.min(b.step + 1, last) } : b)), 4500);
    try {
      const res = await fetch("/api/ai/map", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ subjectId }) });
      const body = await res.json();
      clearInterval(timer);
      if (!res.ok) {
        setBuilding(null);
        setError(body.error ?? "Couldn't build the map.");
        return;
      }
      setBuilding({ step: last, done: true });
      router.push(`/app/map/${body.id}?new=1`);
    } catch {
      clearInterval(timer);
      setBuilding(null);
      setError("Couldn't reach the server. Check your connection.");
    }
  }

  return (
    <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); void handleFiles(e.dataTransfer.files); }}
        className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${drag ? "border-ink bg-mint/30" : "border-line bg-paper"}`}
      >
        <Upload className="mx-auto" aria-hidden />
        <p className="mt-2 font-bold">Drop your notes here</p>
        <p className="text-sm text-muted">PDF of class notes, a textbook chapter or a worksheet</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <button className="btn btn-soft btn-sm" onClick={() => fileRef.current?.click()}><FileText size={16} aria-hidden /> Choose PDF</button>
          <button className="btn btn-soft btn-sm" onClick={() => pasteRef.current?.showModal()}><ClipboardPaste size={16} aria-hidden /> Paste text</button>
        </div>
        <input ref={fileRef} type="file" accept="application/pdf,.pdf" multiple className="sr-only" onChange={(e) => e.target.files && handleFiles(e.target.files)} aria-label="Choose PDF files" />
      </div>
      <p className="text-xs text-muted">
        Your notes are sent to Google&apos;s free Gemini AI to build the map. Free-tier data may be used by Google to improve its products, so don&apos;t upload anything private. Your files are never shared with other students.
      </p>

      {status && <p role="status" className="text-sm font-semibold">{status}</p>}
      {error && <p role="alert" className="rounded-xl bg-[#b23a5b14] text-[#8a2443] px-4 py-3 text-sm font-semibold">{error}</p>}

      {materials.length > 0 && (
        <ul className="grid gap-1.5" aria-label="Uploaded notes">
          {materials.map((m) => (
            <li key={m.id} className="flex items-center gap-2 rounded-xl bg-paper-2 px-3 py-2">
              <FileText size={16} aria-hidden />
              <span className="flex-1 min-w-0 truncate font-semibold">{m.filename}</span>
              <span className="text-xs text-muted">{m.pages ? `${m.pages} p.` : ""}</span>
              <button className="grid place-items-center size-11 rounded-full hover:bg-card" aria-label={`Remove ${m.filename}`} onClick={() => start(async () => { await deleteMaterial(m.id, subjectId); router.refresh(); })}>
                <Trash2 size={15} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {building ? (
        <div
          className="btn build-bar"
          role="progressbar"
          aria-label="Building your map"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(buildFill(building.step, BUILD_STEPS.length, building.done) * 100)}
          aria-valuetext={building.done ? "Map ready" : BUILD_STEPS[building.step]}
          data-last={!building.done && building.step === BUILD_STEPS.length - 1 ? "" : undefined}
          style={{ ["--fill" as string]: buildFill(building.step, BUILD_STEPS.length, building.done) }}
        >
          <span className="build-fill" aria-hidden />
          <span key={building.done ? "done" : building.step} className="build-label inline-flex items-center gap-2">
            {building.done ? (
              <>
                <Check size={18} aria-hidden /> Map ready
              </>
            ) : (
              <>{BUILD_STEPS[building.step]}…</>
            )}
          </span>
        </div>
      ) : (
        materials.length > 0 && (
          <button className={`btn ${hasMap ? "btn-ghost" : "btn-primary"}`} onClick={build} disabled={pending}>
            <Network size={18} aria-hidden /> {hasMap ? "Rebuild map from notes" : "Build my concept map"}
          </button>
        )
      )}

      <p className="sr-only" aria-live="polite">{building ? (building.done ? "Map ready" : BUILD_STEPS[building.step]) : ""}</p>

      <dialog ref={pasteRef} className="sheet" aria-labelledby="paste-h">
        <form onSubmit={savePaste} className="p-6 grid gap-4">
          <h2 id="paste-h" className="text-2xl font-extrabold">Paste your notes</h2>
          <label className="grid gap-1.5 font-semibold">
            Title
            <input className="field font-normal" value={paste.title} onChange={(e) => setPaste({ ...paste, title: e.target.value })} placeholder="Chapter 3 notes" />
          </label>
          <label className="grid gap-1.5 font-semibold">
            Notes
            <textarea className="field font-normal min-h-56" value={paste.text} onChange={(e) => setPaste({ ...paste, text: e.target.value })} required maxLength={120_000} />
          </label>
          {error && <p role="alert" className="text-[#8a2443] font-semibold">{error}</p>}
          <div className="flex gap-2 justify-end">
            <button type="button" className="btn btn-ghost" onClick={() => pasteRef.current?.close()}>Cancel</button>
            <button className="btn btn-primary" disabled={pending || !paste.text.trim()}>Save notes</button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
