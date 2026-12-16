"use client";

import { BackupChoice } from "@/components/ui/BackupChoice";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ClipboardPaste, FileText, Network, Trash2, Upload } from "lucide-react";
import { deleteMaterial, saveMaterial } from "@/app/app/subjects/materials";
import type { MaterialRow } from "@/lib/db/types";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { postAI, type AIPhase } from "@/lib/ai/progress";
import { AIWait } from "@/components/ui/AIWait";

export function MaterialsPanel({ subjectId, materials, hasMap }: { subjectId: string; materials: MaterialRow[]; hasMap: boolean; topicTitles: string[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const pasteRef = useRef<HTMLDialogElement>(null);
  const [drag, setDrag] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [building, setBuilding] = useState<AIPhase | "preparing" | "ready" | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pagesRead, setPagesRead] = useState<{ count: number; total: number } | null>(null);
  const [paste, setPaste] = useState({ title: "", text: "" });
  const [pending, start] = useTransition();

  async function handleFiles(files: FileList | File[]) {
    if (uploading || building) return;
    setError(null);
    const list = [...files].filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    if (!list.length) {
      setError("Drop a PDF, or paste your notes as text.");
      return;
    }
    setUploading(true);
    let notice: string | null = null;
    for (const file of list) {
      if (file.size > 25 * 1024 * 1024) {
        setError(`${file.name} is over 25 MB. Try a smaller chapter.`);
        continue;
      }
      try {
        setStatus(`Reading ${file.name}…`);
        const { extractPdfPages } = await import("@/lib/pdf/extract");
        const pages = await extractPdfPages(file, (n, t) => {
          setStatus(`Reading ${file.name} · page ${n} of ${t}`);
          setPagesRead({ count: n, total: t });
        });
        setPagesRead(null);
        setStatus(`Uploading ${file.name}…`);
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
        setStatus(`Saving notes from ${file.name}…`);
        const r = await saveMaterial({ subjectId, filename: file.name, pages, storagePath });
        if (r.error) setError(r.error);
        else if (r.truncated) notice = `Backtrack used the first part of ${file.name}.`;
      } catch {
        setError(`Couldn't read ${file.name}. Is it a normal (not password-protected) PDF?`);
      }
    }
    setStatus(notice);
    setPagesRead(null);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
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

  async function build(starter = false) {
    setError(null);
    setBuilding(starter ? "local" : "preparing");
    try {
      const res = await postAI("/api/ai/map", { subjectId, starter }, setBuilding);
      const body = await res.json();
      if (!res.ok) {
        setBuilding(null);
        setError(body.error ?? "Couldn't build the map.");
        return;
      }
      setBuilding("ready");
      router.push(`/app/map/${body.id}?new=1`);
    } catch {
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
          <button disabled={uploading || !!building} className="btn btn-soft btn-sm" onClick={() => fileRef.current?.click()}><FileText size={16} aria-hidden /> Choose PDF</button>
          <button disabled={uploading || !!building} className="btn btn-soft btn-sm" onClick={() => pasteRef.current?.showModal()}><ClipboardPaste size={16} aria-hidden /> Paste text</button>
        </div>
        <input disabled={uploading || !!building} ref={fileRef} type="file" accept="application/pdf,.pdf" multiple className="sr-only" onChange={(e) => e.target.files && handleFiles(e.target.files)} aria-label="Choose PDF files" />
      </div>
      <p className="text-xs text-muted">
        AI maps send note text to Google Gemini. Starter maps use your saved notes without contacting an AI provider. Free-tier data may be used by Google to improve its products, so don&apos;t upload anything private. Your files are never shared with other students.
      </p>
      <BackupChoice />

      {status && <p role="status" className="text-sm font-semibold">{status}</p>}
      {pagesRead && <progress className="w-full accent-mint-dark" aria-label="PDF pages read" value={pagesRead.count} max={pagesRead.total} />}
      {error && <p role="alert" className="rounded-xl bg-[#b23a5b14] text-[#8a2443] px-4 py-3 text-sm font-semibold">{error}</p>}

      {materials.length > 0 && (
        <ul className="grid gap-1.5" aria-label="Uploaded notes">
          {materials.map((m) => (
            <li key={m.id} className="flex items-center gap-2 rounded-xl bg-paper-2 px-3 py-2">
              <FileText size={16} aria-hidden />
              <span className="flex-1 min-w-0 truncate font-semibold">{m.filename}</span>
              <span className="text-xs text-muted">{m.pages ? `${m.pages} p.` : ""}</span>
              <button disabled={uploading || !!building} className="grid place-items-center size-11 rounded-full hover:bg-card" aria-label={`Remove ${m.filename}`} onClick={() => start(async () => { await deleteMaterial(m.id, subjectId); router.refresh(); })}>
                <Trash2 size={15} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {building === "ready" ? (
        <p className="btn bg-mint" role="status"><Check size={18} aria-hidden /> Map saved. Opening…</p>
      ) : building ? (
        <div className="rounded-2xl bg-paper-2 p-4">
          <AIWait compact phase={building === "preparing" ? undefined : building}
            label={building === "preparing" ? "Loading your saved notes…" : "Finding concepts and linking prerequisites…"} />
        </div>
      ) : (
        materials.length > 0 && (
          <div className="flex flex-wrap gap-2">
          <button className={`btn ${hasMap ? "btn-ghost" : "btn-primary"}`} onClick={() => build()} disabled={pending || uploading}>
            <Network size={18} aria-hidden /> {hasMap ? "Rebuild map from notes" : "Build my concept map"}
          </button>
          <button className="btn btn-soft" onClick={() => build(true)} disabled={pending || uploading}>Starter map without AI</button>
          </div>
        )
      )}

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
