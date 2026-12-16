"use client";

import { postAI, type AIPhase, type Report } from "@/lib/ai/progress";
import { AIWait } from "@/components/ui/AIWait";
import { StudyBackup } from "@/components/learn/StudyBackup";

import { SaveNotice, useSave } from "./SaveNotice";
import { useEffect, useState } from "react";
import { Check, RotateCcw, ShieldAlert } from "lucide-react";
import { nextStepAfter } from "@/lib/flow";
import { recordOutcome } from "@/app/app/map/[id]/learn-actions";
import { MasteredMoment } from "./MasteredMoment";
import { NextStepBar } from "./NextStepBar";

type Round = { roundId: string; problem: string; steps: { id: string; text: string }[]; flawCount: number };
type Fix = { id: string; text: string; misconceptionTag: string; misconception: string; fix: string };
type Graded = { hits: string[]; misses: string[]; falsePicks: string[]; passed: boolean; fixes: Fix[] };
type Api = { create(): Promise<Round>; grade(roundId: string, picked: string[]): Promise<Graded> };

function liveApi(mapId: string, nodeId: string, report?: Report): Api {
  const post = async (body: object) => {
    const res = await postAI("/api/ai/flaw", body, report);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
    return json;
  };
  return { create: () => post({ mode: "create", mapId, nodeId }), grade: (roundId, picked) => post({ mode: "grade", roundId, picked }) };
}

export function FindTheFlaw({ mapId, nodeId, nodeName, target, targetName, opens = [], api, persist = true }: { mapId: string; nodeId: string; nodeName: string; target?: string | null; targetName?: string | null; opens?: string[]; api?: Api; persist?: boolean }) {
  const { save, retry } = useSave();
  const [round, setRound] = useState<Round | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [graded, setGraded] = useState<Graded | null>(null);
  const [progress, setProgress] = useState<AIPhase>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (api ?? liveApi(mapId, nodeId, (p) => { if (!cancelled) setProgress(p); }))
      .create()
      .then((r) => !cancelled && setRound(r))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Couldn't write the challenge."));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapId, nodeId, attempt]);

  async function submit() {
    if (!round) return;
    setBusy(true);
    try {
      const g = await (api ?? liveApi(mapId, nodeId)).grade(round.roundId, picked);
      setGraded(g);
      if (persist)
        save(() => recordOutcome({
          mapId,
          nodeId,
          mastery: g.passed ? "green" : "amber",
          misconceptions: g.fixes.filter((f) => g.misses.includes(f.id)).map((f) => ({ tag: f.misconceptionTag, text: f.misconception })),
          session: `Find the Flaw on ${nodeName}: ${g.passed ? "passed" : "missed something"}`,
        }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't check your answer.");
    } finally {
      setBusy(false);
    }
  }

  if (error)
    return (
      <div role="alert" className="card p-6 grid gap-3 max-w-2xl">
        <p className="font-semibold">{error}</p>
        <button className="btn btn-soft justify-self-start" onClick={() => { setProgress(undefined); setError(null); setRound(null); setGraded(null); setPicked([]); setAttempt((a) => a + 1); }}><RotateCcw size={16} aria-hidden /> Try again</button>
        {persist && <StudyBackup mapId={mapId} nodeId={nodeId} mode="flaw" />}
      </div>
    );
  if (!round)
    return (
      <AIWait phase={progress} label={`Preparing a challenge on ${nodeName}…`} />
    );

  const fixFor = (id: string) => graded?.fixes.find((f) => f.id === id);
  return (
    <div className="grid gap-4 max-w-3xl">
      <SaveNotice retry={retry} />
      <section className="card p-6">
        <p className="flex items-center gap-2 text-sm font-semibold text-muted"><ShieldAlert size={16} aria-hidden /> A classmate&apos;s solution</p>
        <p className="mt-2 font-display text-xl font-extrabold whitespace-pre-wrap">{round.problem}</p>
        <p className="mt-2 text-muted">
          {round.flawCount === 1 ? "There is one mistake" : `There are ${round.flawCount} mistakes`} in the working below. Tap the {round.flawCount === 1 ? "step" : "steps"} where it goes wrong.
        </p>
      </section>
      <ol className="grid gap-2" aria-label="Solution steps">
        {round.steps.map((s, i) => {
          const on = picked.includes(s.id);
          const g = graded ? (graded.hits.includes(s.id) ? "hit" : graded.misses.includes(s.id) ? "miss" : graded.falsePicks.includes(s.id) ? "false" : "ok") : null;
          const fix = fixFor(s.id);
          return (
            <li key={s.id}>
              <button
                disabled={Boolean(graded)}
                aria-pressed={on}
                onClick={() => setPicked((p) => (on ? p.filter((x) => x !== s.id) : [...p, s.id]))}
                className={`w-full text-left rounded-2xl border-2 px-4 py-3 flex gap-3 transition-colors ${
                  g === "hit" ? "border-m-green bg-m-green/10" : g === "miss" ? "border-m-gap bg-m-gap/10" : g === "false" ? "border-m-amber bg-m-amber/10" : on ? "border-ink bg-mint/30" : "border-line bg-card hover:border-ink/50"
                }`}
              >
                <span className="grid place-items-center size-7 shrink-0 rounded-full bg-paper-2 text-sm font-bold" aria-hidden>{i + 1}</span>
                <span className="flex-1">
                  <span className="block whitespace-pre-wrap">{s.text}</span>
                  {g === "hit" && <span className="block mt-1 text-sm font-semibold text-[#24603a]">Caught it.</span>}
                  {g === "miss" && <span className="block mt-1 text-sm font-semibold text-[#8a2443]">You missed this one.</span>}
                  {g === "false" && <span className="block mt-1 text-sm font-semibold">This step was actually fine.</span>}
                  {fix && (
                    <span className="block mt-2 rounded-xl bg-paper px-3 py-2 text-sm">
                      <strong>Should be:</strong> {fix.fix}
                      <br />
                      <span className="text-muted">The mistake comes from thinking: {fix.misconception}</span>
                    </span>
                  )}
                </span>
                {on && !graded && <Check className="shrink-0" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ol>
      {!graded ? (
        <button className="btn btn-primary justify-self-start" disabled={busy || picked.length === 0} onClick={submit}>
          {busy ? "Checking…" : picked.length ? `Check my ${picked.length === 1 ? "pick" : "picks"}` : "Tap a step first"}
        </button>
      ) : (
        <>
          {graded.passed ? (
            <MasteredMoment nodeName={nodeName} opens={opens} target={targetName} />
          ) : (
            <p className="font-display text-2xl font-extrabold" role="status">Not quite. Look at the fixes above.</p>
          )}
          {(() => {
            const step = nextStepAfter({ kind: "flaw", nodeId, passed: graded.passed, target });
            return (
              <NextStepBar
                mapId={mapId}
                step={step}
                nodeName={step.feature === "retest" ? targetName ?? nodeName : nodeName}
                target={target}
                note={
                  !graded.passed
                    ? "Let's go over the idea once more."
                    : step.feature === "retest"
                      ? `${nodeName} is fixed and will be checked again tomorrow. Now see if ${targetName ?? "the original topic"} makes sense.`
                      : "It's now marked understood. Backtrack will check it again tomorrow so it sticks."
                }
              />
            );
          })()}
        </>
      )}
    </div>
  );
}
