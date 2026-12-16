"use client";

import { SaveNotice, useSave } from "./SaveNotice";
import { useRef, useState } from "react";
import { Camera, ImageUp, Loader2, RotateCcw, ScanSearch } from "lucide-react";
import { imageProblem, prepareImage } from "@/lib/image";
import { nextStepAfter } from "@/lib/flow";
import { recordOutcome } from "@/app/app/map/[id]/learn-actions";
import { NextStepBar } from "./NextStepBar";
import type { XrayOut } from "@/lib/ai/schemas";

type MapOption = { id: string; label: string };
type Result = XrayOut & { nodeName: string | null };

export function XRay({ maps, defaultMapId }: { maps: MapOption[]; defaultMapId: string | null }) {
  const { save, retry } = useSave();
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const [mapId, setMapId] = useState(defaultMapId ?? maps[0]?.id ?? "");
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  async function run(file: File) {
    setError(null);
    setResult(null);
    const problem = imageProblem(file);
    if (problem) return setError(problem);
    setBusy(true);
    try {
      const image = await prepareImage(file);
      setPreview(`data:${image.mediaType};base64,${image.base64}`);
      const res = await fetch("/api/ai/xray", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mapId: mapId || null, image }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Couldn't read that photo.");
      setResult(body);
      if (mapId && body.nodeId && body.brokenLine >= 0)
        save(() => recordOutcome({ mapId, nodeId: body.nodeId, misconceptions: [{ tag: body.misconceptionTag, text: body.misconception }], session: `X-ray found a mistake about ${body.nodeName}` }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read that photo.");
    } finally {
      setBusy(false);
    }
  }

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) void run(f);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr] max-w-6xl">
      <SaveNotice retry={retry} />
      <div className="grid gap-4 content-start">
        <div className="card p-5 grid gap-4">
          {maps.length > 0 ? (
            <label className="grid gap-1.5 font-semibold">
              Which subject is this?
              <select className="field font-normal" value={mapId} onChange={(e) => setMapId(e.target.value)}>
                {maps.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                <option value="">Not sure / none</option>
              </select>
            </label>
          ) : (
            <p className="text-sm text-muted">Tip: build a concept map from your notes first, and X-ray can tell you which concept the mistake is really about.</p>
          )}
          <div
            className="rounded-2xl border-2 border-dashed border-line bg-paper p-6 text-center"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) void run(f); }}
          >
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Your working" className="mx-auto max-h-80 rounded-xl" />
            ) : (
              <>
                <ScanSearch className="mx-auto" size={32} aria-hidden />
                <p className="mt-2 font-bold">A photo of a question you got wrong</p>
                <p className="text-sm text-muted">Show your working. Handwriting is fine.</p>
              </>
            )}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button className="btn btn-primary btn-sm" onClick={() => camRef.current?.click()} disabled={busy}><Camera size={16} aria-hidden /> Take photo</button>
              <button className="btn btn-soft btn-sm" onClick={() => fileRef.current?.click()} disabled={busy}><ImageUp size={16} aria-hidden /> Upload</button>
            </div>
            <input ref={camRef} type="file" accept="image/*" capture="environment" className="sr-only" onChange={pick} aria-label="Take a photo" />
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pick} aria-label="Upload a photo" />
          </div>
          <p className="text-xs text-muted">Photos are sent to Google&apos;s free Gemini AI to be read and aren&apos;t stored by Backtrack. Don&apos;t include names or faces.</p>
        </div>
      </div>

      <div className="grid gap-4 content-start" aria-live="polite">
        {busy && <div className="card p-8 grid place-items-center gap-3" role="status"><Loader2 className="animate-spin" aria-hidden /><p className="font-semibold">Reading your working…</p></div>}
        {error && (
          <div role="alert" className="card p-5 grid gap-3">
            <p className="font-semibold text-[#8a2443]">{error}</p>
            <button className="btn btn-soft btn-sm justify-self-start" onClick={() => fileRef.current?.click()}><RotateCcw size={16} aria-hidden /> Try another photo</button>
          </div>
        )}
        {result && !result.readable && <div className="card p-5"><p className="font-semibold">I couldn&apos;t read any working in that photo. Try a closer, brighter shot.</p></div>}
        {result && result.readable && (
          <>
            <section className="card p-5" aria-labelledby="lines-h">
              <h2 id="lines-h" className="text-xl font-extrabold">Your working</h2>
              <ol className="mt-3 grid gap-1.5 font-mono text-[0.95rem]">
                {result.lines.map((l, i) => (
                  <li key={i} className={`rounded-lg px-3 py-1.5 ${i === result.brokenLine ? "bg-m-gap/15 ring-2 ring-m-gap" : i > result.brokenLine && result.brokenLine >= 0 ? "text-muted" : ""}`}>
                    {l}
                    {i === result.brokenLine && <span className="block font-sans text-sm font-bold text-[#8a2443]">This is where it goes wrong</span>}
                  </li>
                ))}
              </ol>
            </section>
            {result.brokenLine >= 0 ? (
              <section className="print-card p-6" aria-labelledby="mis-h">
                <p className="text-sm font-semibold text-muted">The misconception</p>
                <h2 id="mis-h" className="mt-1 font-display text-2xl font-extrabold">{result.misconception}</h2>
                <p className="mt-3">{result.explanation}</p>
                {result.correctedLine && <p className="mt-3 rounded-xl bg-m-green/15 px-3 py-2 font-mono">{result.correctedLine}</p>}
                {result.nodeName && <p className="mt-3 text-muted">This is really about <strong className="text-ink">{result.nodeName}</strong>.</p>}
              </section>
            ) : (
              <div className="card p-5"><p className="font-semibold">Every line checks out. If you were marked wrong, check the question asked for what you gave.</p></div>
            )}
            {mapId && result.nodeId && result.brokenLine >= 0 && result.nodeName && (
              <NextStepBar mapId={mapId} step={nextStepAfter({ kind: "xray", nodeId: result.nodeId })} nodeName={result.nodeName} note="Find out whether something underneath is missing." />
            )}
          </>
        )}
      </div>
    </div>
  );
}
