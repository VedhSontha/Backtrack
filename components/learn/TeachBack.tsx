"use client";

import { postAI, type AIPhase } from "@/lib/ai/progress";
import { AIWait } from "@/components/ui/AIWait";
import { StudyBackup } from "@/components/learn/StudyBackup";
import Link from "next/link";

import { SaveNotice, useSave } from "./SaveNotice";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Mic, MicOff, Send, XCircle } from "lucide-react";
import type { TeachReport } from "@/lib/ai/schemas";
import { canFinish, mustFinish, type Turn } from "@/lib/teachback";
import { doubtedConcepts } from "@/lib/doubts";
import { nextStepAfter } from "@/lib/flow";
import { nextMastery } from "@/lib/mastery";
import { useSpeechToText } from "@/lib/speech";
import { useLang } from "@/components/providers/LangProvider";
import { recordOutcome } from "@/app/app/map/[id]/learn-actions";
import { NextStepBar } from "./NextStepBar";

type Call = (body: { turns: Turn[]; finish?: boolean }) => Promise<{ reply?: string; report?: TeachReport }>;

export function TeachBack({ mapId, nodeId, nodeName, target, concepts = [], call: callOverride, persist = true, onComplete }: {
  mapId: string; nodeId: string; nodeName: string; target?: string | null;
  /** Every concept on the map, so a doubt the student mentions about another one can be suggested next. */
  concepts?: { id: string; name: string }[];
  call?: Call; persist?: boolean; onComplete?: () => void;
}) {
  const { save, retry } = useSave();
  const { lang } = useLang();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<"reply" | "report" | null>(null);
  const [progress, setProgress] = useState<AIPhase>();
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<TeachReport | null>(null);
  const speech = useSpeechToText(lang);
  const endRef = useRef<HTMLDivElement>(null);

  const call: Call =
    callOverride ??
    (async (body) => {
      const res = await postAI("/api/ai/teachback", { mapId, nodeId, ...body }, setProgress);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "The classmate didn't answer. Try again.");
      return json;
    });

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce" ? "instant" : "smooth", block: "nearest" });
  }, [turns, report]);

  async function finish(all: Turn[]) {
    setProgress(undefined);
    setBusy("report");
    setError(null);
    try {
      const { report: r } = await call({ turns: all, finish: true });
      if (!r) throw new Error("No report.");
      setReport(r);
      const unsure = doubtedConcepts(all, concepts, nodeId).map((id) => concepts.find((c) => c.id === id)!.name);
      if (persist)
        save(() => recordOutcome({
          mapId,
          nodeId,
          mastery: nextMastery("untested", r.verdict),
          misconceptions: r.wrong.map((w) => ({ tag: w.misconceptionTag, text: w.claim })),
          session: `Taught back ${nodeName}: ${r.verdict}${unsure.length ? `. Said they were unsure about ${unsure.join(", ")}` : ""}`,
        }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = (draft || speech.transcript).trim();
    if (!text || busy) return;
    if (speech.listening) speech.stop();
    const next: Turn[] = [...turns, { role: "student", text }];
    setTurns(next);
    setDraft("");
    if (mustFinish(next)) return finish(next);
    setProgress(undefined);
    setBusy("reply");
    setError(null);
    try {
      const { reply } = await call({ turns: next });
      setTurns([...next, { role: "classmate", text: reply ?? "Hmm, can you say more?" }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  const value = speech.listening ? speech.transcript : draft;

  if (report) {
    const step = nextStepAfter({ kind: "teachback", nodeId, verdict: report.verdict });
    const Icon = report.verdict === "correct" ? CheckCircle2 : XCircle;
    const unsure = onComplete ? [] : doubtedConcepts(turns, concepts, nodeId).map((id) => concepts.find((c) => c.id === id)!);
    return (
      <div className="grid gap-4 max-w-3xl">
        <SaveNotice retry={retry} />
        <section className="print-card p-6 sm:p-8" aria-labelledby="rep-h">
          <p className="text-sm font-semibold text-muted">Your teach-back</p>
          <h2 id="rep-h" className="mt-1 flex items-center gap-2 font-display text-3xl font-extrabold">
            <Icon className={report.verdict === "correct" ? "text-m-green" : report.verdict === "partial" ? "text-m-amber" : "text-m-gap"} aria-hidden />
            {report.verdict === "correct" ? "You could teach this" : report.verdict === "partial" ? "Nearly there" : "Not yet"}
          </h2>
          <p className="mt-2">{report.summary}</p>
        </section>
        <div className="grid gap-4 sm:grid-cols-2">
          {report.good.length > 0 && (
            <section className="card p-5"><h3 className="font-extrabold">What you got right</h3><ul className="mt-2 list-disc pl-5 grid gap-1">{report.good.map((g) => <li key={g}>{g}</li>)}</ul></section>
          )}
          {report.skipped.length > 0 && (
            <section className="card p-5"><h3 className="font-extrabold">What you left out</h3><ul className="mt-2 list-disc pl-5 grid gap-1">{report.skipped.map((g) => <li key={g}>{g}</li>)}</ul></section>
          )}
        </div>
        {report.wrong.length > 0 && (
          <section className="card p-5 border-2 border-m-gap/30">
            <h3 className="font-extrabold">To fix</h3>
            <ul className="mt-2 grid gap-3">
              {report.wrong.map((w) => (
                <li key={w.claim}><p className="line-through decoration-m-gap/60">{w.claim}</p><p className="font-semibold">{w.fix}{w.page ? <span className="text-muted font-normal"> · notes p. {w.page}</span> : null}</p></li>
              ))}
            </ul>
          </section>
        )}
        {unsure.length > 0 && (
          <section className="card p-5" aria-labelledby="unsure-h">
            <h3 id="unsure-h" className="font-extrabold">You said you weren&apos;t sure about {unsure.map((c) => c.name).join(", ")}</h3>
            <p className="mt-1 text-ink-2">{unsure.length === 1 ? "It's" : "They're"} on your map. A few quick questions will show whether there&apos;s a real gap.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {unsure.map((c) => (
                <Link key={c.id} href={`/app/map/${mapId}/rootcause?node=${encodeURIComponent(c.id)}`} className="btn btn-soft btn-sm">Check {c.name}</Link>
              ))}
            </div>
          </section>
        )}
        {onComplete ? (
          <button className="btn btn-primary justify-self-start" onClick={onComplete}>Continue</button>
        ) : (
          <NextStepBar mapId={mapId} step={step} nodeName={nodeName} target={target} note={step.feature === "flaw" ? "Can you catch mistakes others make with it?" : "Let's go over it once more."} />
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-4 max-w-3xl">
      <SaveNotice retry={retry} />
      <div className="card p-5 grid gap-3" aria-live="polite">
        <div className="flex gap-3">
          <span className="grid place-items-center size-10 shrink-0 rounded-full bg-mint font-display font-extrabold" aria-hidden>A</span>
          <p className="rounded-2xl rounded-tl-sm bg-paper-2 px-4 py-3">
            Hey, I missed the class on <strong>{nodeName}</strong>. Can you explain it to me like I&apos;ve never heard of it?
          </p>
        </div>
        {turns.map((t, i) =>
          t.role === "student" ? (
            <p key={i} className="justify-self-end max-w-[85%] rounded-2xl rounded-tr-sm bg-plum text-paper px-4 py-3 whitespace-pre-wrap">{t.text}</p>
          ) : (
            <div key={i} className="flex gap-3">
              <span className="grid place-items-center size-10 shrink-0 rounded-full bg-mint font-display font-extrabold" aria-hidden>A</span>
              <p className="rounded-2xl rounded-tl-sm bg-paper-2 px-4 py-3"><span className="sr-only">Classmate: </span>{t.text}</p>
            </div>
          ),
        )}
        {busy && <AIWait compact phase={progress} label={busy === "report" ? "Writing your report…" : "Your classmate is thinking…"} />}
        <div ref={endRef} />
      </div>
      {error && <p role="alert" className="rounded-xl bg-m-gap/10 text-[#8a2443] px-4 py-3 font-semibold">{error}</p>}
      {error && persist && <StudyBackup mapId={mapId} nodeId={nodeId} mode="teachback" />}

      <form onSubmit={send} className="grid gap-2">
        <label htmlFor="tb-input" className="font-semibold">Your explanation</label>
        <textarea id="tb-input" className="field min-h-28" value={value} onChange={(e) => setDraft(e.target.value)} placeholder="Explain it in your own words…" readOnly={speech.listening} maxLength={2000} />
        <div className="flex flex-wrap gap-2">
          {speech.supported && (
            <button type="button" className={`btn ${speech.listening ? "bg-m-gap text-white" : "btn-soft"}`} onClick={() => (speech.listening ? (setDraft(speech.transcript), speech.stop()) : speech.start())} aria-pressed={speech.listening}>
              <span className="icon-swap" aria-hidden>
                <Mic size={18} className="pop-icon" data-off={speech.listening || undefined} />
                <MicOff size={18} className="pop-icon" data-off={!speech.listening || undefined} />
              </span>{" "}
              {speech.listening ? "Stop" : "Speak"}
            </button>
          )}
          <button className="btn btn-primary" disabled={!!busy || !value.trim()}><Send size={18} aria-hidden /> Send</button>
          {canFinish(turns) && <button type="button" className="btn btn-ghost ml-auto" disabled={!!busy} onClick={() => finish(turns)}>Finish and get feedback</button>}
        </div>
      </form>
    </div>
  );
}
