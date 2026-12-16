"use client";

import { BackupChoice } from "@/components/ui/BackupChoice";

import { backupAllowed } from "@/lib/ai/progress";
import { AIWait } from "@/components/ui/AIWait";

import { useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import type { PilotMCQ } from "@/lib/pilot";
import { draftTests, saveTests } from "@/app/app/pilot/actions";

function QEdit({ q, onChange, nodeName }: { q: PilotMCQ; onChange: (q: PilotMCQ) => void; nodeName: string }) {
  return (
    <div className="rounded-2xl border border-line p-3 grid gap-2">
      <p className="text-xs font-semibold text-muted">{nodeName}</p>
      <textarea className="field min-h-16" aria-label="Question" value={q.prompt} onChange={(e) => onChange({ ...q, prompt: e.target.value })} />
      {q.options.map((o, j) => (
        <div key={j} className="flex items-center gap-2">
          <input type="radio" name={`ans-${q.id}`} aria-label={`Option ${j + 1} is correct`} checked={q.answer === j} onChange={() => onChange({ ...q, answer: j })} className="accent-plum size-4" />
          <input className="field flex-1 py-1.5" aria-label={`Option ${j + 1}`} value={o} onChange={(e) => onChange({ ...q, options: q.options.map((x, k) => (k === j ? e.target.value : x)) })} />
        </div>
      ))}
    </div>
  );
}

export function TestEditor({ pilotId, a, b, names, locked, instant }: { pilotId: string; a: PilotMCQ[]; b: PilotMCQ[]; names: Record<string, string>; locked: boolean; instant: { a: PilotMCQ[]; b: PilotMCQ[] } | null }) {
  const [ta, setA] = useState(a);
  const [tb, setB] = useState(b);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const draft = () => start(async () => {
    setMsg(null);
    try {
      const result = await draftTests(pilotId, backupAllowed());
      if ("error" in result) {
        if (!ta.length && instant && result.code && !["pending","save","blocked"].includes(result.code)) {
          setA(instant.a);
          setB(instant.b);
          setMsg(result.error + " These editable questions use your map’s definitions. Review and save them before opening.");
        } else setMsg(result.error);
        return;
      }
      setA(result.a);
      setB(result.b);
      setMsg("AI draft saved. Review both quizzes before opening.");
    } catch {
      setMsg("Couldn't confirm the AI draft. Refresh to check whether it saved.");
    }
  });

  if (!ta.length)
    return (
      <div className="grid gap-3">
        <p className="text-muted">Backtrack drafts two matched 6-question quizzes from your map (same ideas, different questions). You can edit both before opening.</p>
        <BackupChoice />
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" disabled={pending || locked} onClick={draft}>
            <Sparkles size={18} aria-hidden /> {pending ? "Drafting…" : "Draft with AI"}
          </button>
          {!locked && <button className="btn btn-soft" disabled={pending || !Object.keys(names).length} onClick={() => {
            const ids = Object.keys(names);
            const blank = (side: string) => Array.from({ length: 6 }, (_, i) => ({
              id: side + (i + 1), nodeId: ids[i % ids.length], prompt: "", options: ["", "", "", ""], answer: -1,
            }));
            setA(instant?.a ?? blank("a"));
            setB(instant?.b ?? blank("b"));
            setMsg(instant ? "Map draft only. Check each answer and distractor, then save both quizzes before opening." : "Write both questions for each topic, choose the correct answers, then save.");
          }}>{instant ? "Draft instantly from map" : "Write quizzes manually"}</button>}
        </div>
        {instant && <p className="text-sm text-muted">The instant option uses concept names and definitions from your map. No Gemini request needed.</p>}
        {pending && <AIWait compact label="Preparing the two quizzes…" />}
        {msg && <p role="alert" className="font-semibold text-[#8a2443]">{msg}</p>}
      </div>
    );

  if (locked)
    return (
      <div className="grid md:grid-cols-2 gap-4">
        {[["Quiz A (before)", ta], ["Quiz B (after)", tb]].map(([t, qs]) => (
          <div key={t as string}><h3 className="font-extrabold mb-2">{t as string}</h3>
            <ol className="grid gap-2 list-decimal pl-5">{(qs as PilotMCQ[]).map((q) => <li key={q.id}>{q.prompt} <span className="text-muted">({q.options[q.answer]})</span></li>)}</ol>
          </div>
        ))}
      </div>
    );

  return (
    <div className="grid gap-4">
      <BackupChoice />
      {msg && <p role="status" className="font-semibold">{msg}</p>}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="grid gap-3 content-start"><h3 className="font-extrabold">Quiz A (before)</h3>{ta.map((q, i) => <QEdit key={q.id} q={q} nodeName={names[q.nodeId] ?? q.nodeId} onChange={(n) => setA(ta.map((x, k) => (k === i ? n : x)))} />)}</div>
        <div className="grid gap-3 content-start"><h3 className="font-extrabold">Quiz B (after)</h3>{tb.map((q, i) => <QEdit key={q.id} q={q} nodeName={names[q.nodeId] ?? q.nodeId} onChange={(n) => setB(tb.map((x, k) => (k === i ? n : x)))} />)}</div>
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <button className="btn btn-primary" disabled={pending} onClick={() => start(async () => { const r = await saveTests(pilotId, ta, tb); setMsg(r.error ?? "Saved."); })}>Save quizzes</button>
        <button className="btn btn-ghost" disabled={pending} onClick={draft}>Redraft with AI</button>
      </div>
    </div>
  );
}
