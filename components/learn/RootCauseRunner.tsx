"use client";

import { postAI, type AIPhase, type Report } from "@/lib/ai/progress";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AlertTriangle, CalendarPlus, CircleCheck, CircleHelp, Crosshair, Network, Search } from "lucide-react";
import type { Graph, Mastery } from "@/lib/graph/types";
import { diagRound, finishRound } from "@/lib/rootcause/round";
import { nextStep, outcome, recordAnswer, startRun, type NodeResult, type Outcome, type RCState } from "@/lib/rootcause/engine";
import type { Attempt } from "@/lib/journey";
import type { MCQ } from "@/lib/rootcause/mcq";
import { estimateMinutes, recoveryPath, unlocks } from "@/lib/graph/unlock";
import { depths } from "@/lib/graph/dag";
import { nextStepAfter } from "@/lib/flow";
import { saveNodeResult, saveSession } from "@/app/app/map/[id]/learn-actions";
import { createTodos } from "@/app/app/planner/actions";
import { Map3D, type Map3DHandle } from "@/components/map/Map3D";
import { AIWait } from "@/components/ui/AIWait";
import { StudyBackup } from "@/components/learn/StudyBackup";
import { QuestionCard, type QuestionResult } from "./QuestionCard";
import { NextStepBar } from "./NextStepBar";

type Diag = { main: MCQ; followUp: MCQ; repeatTags: string[] };
const RESULT_TO_MASTERY: Record<NodeResult, Mastery> = { understood: "green", shaky: "amber", gap: "gap" };

export type Diagnostic = Diag;

const browserStore = () => (typeof window === "undefined" ? null : window.localStorage);

async function fetchDiagnostic(mapId: string, nodeId: string, report?: Report): Promise<Diag> {
  // A new round after each finished diagnosis, so a retest gets fresh questions instead of the cached ones.
  const round = diagRound(browserStore(), mapId, nodeId);
  const res = await postAI("/api/ai/diagnostic", { mapId, nodeId, round }, report);
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? "Couldn't get a question.");
  return body;
}

function subscribeWide(cb: () => void) {
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function RootCauseRunner({
  mapId,
  subjectId,
  graph,
  mastery,
  recentGreen,
  initialTarget,
  loadQuestions = fetchDiagnostic,
  persist = true,
  onComplete,
  demoActions,
  continueLabel,
  allowRestart = true,
  onStart,
  checkFirst,
  confirm,
  summary,
}: {
  mapId: string;
  subjectId: string;
  graph: Graph;
  mastery: Record<string, Mastery>;
  recentGreen: string[];
  initialTarget: string | null;
  /** Override for previews; defaults to the AI route. */
  loadQuestions?: (mapId: string, nodeId: string, report?: Report) => Promise<Diag>;
  /** Save results to the account (off in previews). */
  persist?: boolean;
  /** Pilot mode: replaces the next-step links with one Continue button. */
  /**
   * `focus`: what to learn next: the confirmed gap, else a likely weak spot (a slip, or a right answer you weren't sure of), else null.
   * `kind`: which of those it is. `why`: what the wrong answers on the focus suggested.
   */
  onComplete?: (r: { target: string; root: string | null; rootName: string | null; focus: string | null; confident: string[]; kind: Outcome["kind"]; why: string[] }, mastery: Record<string, Mastery>) => void;
  /** Label for the button that calls onComplete. */
  continueLabel?: (focusName: string | null) => string;
  /** Show "Diagnose something else" at the end (off when the page offers its own way to start over). */
  allowRestart?: boolean;
  /** Public demo: no links into an account; these actions replace the next step. */
  demoActions?: React.ReactNode;
  /** Called when the student picks the concept to diagnose. */
  onStart?: (target: string) => void;
  /** Concepts to check before the target: a retest after a lesson whose checks went badly. */
  checkFirst?: string[];
  /** Concepts that need two right, sure answers: the target, after a lesson on it whose checks failed. */
  confirm?: string[];
  /** Replaces the result card at the end (the demo's journey). Gets the finished run and every answer, in order. */
  summary?: (r: { state: RCState; attempts: Attempt[]; mastery: Record<string, Mastery> }) => React.ReactNode;
}) {
  // The 3D map is only shown on wide screens: don't start WebGL on phones where it's hidden.
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia("(min-width: 1024px)").matches, () => false);
  const name = (id: string) => graph.nodes.find((n) => n.id === id)?.name ?? id;
  // Suggest the most advanced concepts first: that's usually where students feel stuck.
  const levels = useMemo(() => depths(graph), [graph]);
  const [target, setTarget] = useState<string | null>(initialTarget && graph.nodes.some((n) => n.id === initialTarget) ? initialTarget : null);
  const [query, setQuery] = useState("");
  const [state, setState] = useState<RCState | null>(() => (target ? startRun(graph, target, { knownGreen: new Set(recentGreen), checkFirst, confirm }) : null));
  // When a diagnosis finishes, move its concepts to a new round of questions for next time (the demo has fixed questions).
  const finished = state?.done ? state.order.join("|") : null;
  useEffect(() => {
    if (finished && !demoActions) finishRound(browserStore(), mapId, finished.split("|"));
  }, [finished, mapId, demoActions]);
  const [diag, setDiag] = useState<Record<string, Diag>>({});
  const [progress, setProgress] = useState<AIPhase>();
  const [error, setError] = useState<{ id: string; message: string } | null>(null);
  const [retry, setRetry] = useState(0);
  const [notes, setNotes] = useState<Record<string, { tag: string; text: string }[]>>({});
  const [planned, setPlanned] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // Answers are not revealed during the diagnosis (so a follow-up isn't answered with a hint); they're shown at the end.
  const [log, setLog] = useState<{ nodeId: string; q: MCQ; r: QuestionResult }[]>([]);
  const handle = useRef<Map3DHandle>(null);
  const loaded = useRef(new Set<string>());

  const step = state && !state.done ? nextStep(state) : null;
  const live = useMemo(() => {
    const m = { ...mastery };
    for (const [id, r] of Object.entries(state?.results ?? {})) m[id] = RESULT_TO_MASTERY[r];
    return m;
  }, [mastery, state]);

  useEffect(() => {
    if (state?.done && !state.root) handle.current?.fit();
  }, [state?.done, state?.root]);

  // Load the questions for the concept being asked (once per concept).
  const askId = step?.nodeId ?? null;
  useEffect(() => {
    if (!askId || loaded.current.has(askId)) return;
    let cancelled = false;
    (async () => {
      try {
        const body = await loadQuestions(mapId, askId, (p) => { if (!cancelled) setProgress(p); });
        if (cancelled) return;
        loaded.current.add(askId);
        setDiag((d) => ({ ...d, [askId]: body }));
      } catch (e) {
        if (!cancelled) setError({ id: askId, message: e instanceof Error ? e.message : "Couldn't get a question." });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [askId, mapId, retry, loadQuestions]);

  function begin(id: string) {
    setTarget(id);
    setState(startRun(graph, id, { knownGreen: new Set(recentGreen), checkFirst, confirm }));
    onStart?.(id);
  }

  function answer(r: QuestionResult) {
    if (!state || !step) return;
    const d = diag[step.nodeId];
    setLog((l) => [...l, { nodeId: step.nodeId, q: step.followUp ? d.followUp : d.main, r }]);
    const tag = r.chosen.misconceptionTag;
    const seen = r.correct ? [] : [{ tag, text: r.chosen.misconception }];
    const nodeNotes = [...(notes[step.nodeId] ?? []), ...seen];
    setNotes((n) => ({ ...n, [step.nodeId]: nodeNotes }));
    const next = recordAnswer(state, graph, step.nodeId, { grade: r.correct ? "correct" : "wrong", confidence: r.confidence, repeatMisconception: Boolean(tag && d?.repeatTags.includes(tag)) });
    const result = next.results[step.nodeId];
    if (result && !state.results[step.nodeId]) {
      handle.current?.pulse(step.nodeId);
      if (persist) saveNodeResult({ mapId, nodeId: step.nodeId, result, misconceptions: nodeNotes.filter((x) => x.tag) }).catch(() => setSaveFailed(true));
    }
    if (next.done && target && persist) {
      saveSession({ mapId, text: next.root ? `Root Cause on ${name(target)} found ${name(next.root)}` : `Root Cause on ${name(target)}: no gap found` }).catch(() => setSaveFailed(true));
    }
    setProgress(undefined);
    setState(next);
  }

  // ---- pick a concept ----
  if (!state || !target) {
    const matches = query.trim() ? graph.nodes.filter((n) => n.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8) : [...graph.nodes].sort((a, b) => (levels[b.id] ?? 0) - (levels[a.id] ?? 0)).slice(0, 8);
    return (
      <div className="card p-6 max-w-2xl grid gap-4">
        <h2 className="text-2xl font-extrabold">What are you stuck on?</h2>
        <label htmlFor="stuck" className="sr-only">Concept you are stuck on</label>
        <input id="stuck" className="field" placeholder="e.g. chain rule" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
        <ul className="flex flex-wrap gap-2">
          {matches.map((n) => (
            <li key={n.id}><button className="chip min-h-11 px-4" onClick={() => begin(n.id)}><span className="dot" style={{ background: `var(--m-${mastery[n.id] ?? "untested"})` }} aria-hidden /> {n.name}</button></li>
          ))}
        </ul>
        {matches.length === 0 && <p role="status" className="text-sm font-semibold">No matching concept. Try one word from its name.</p>}
        <p className="text-sm text-muted">Backtrack asks a few quick questions, working down from this concept to what it builds on, until it finds where your understanding breaks.</p>
      </div>
    );
  }

  const out = state.done ? outcome(state, graph) : null;
  const focus = !out ? null : out.kind === "gap" || out.kind === "slip" ? out.nodeId : out.kind === "unsure" ? out.nodeIds[0] : null;
  const trace = askId && !state.order.includes(askId) ? [...state.order, askId] : state.order;
  const tracking = askId ?? state.root;
  const path = tracking ? recoveryPath(graph, tracking, target) : [];
  const caption = state.root ? `Root cause · ${name(state.root)}`
    : step?.followUp ? `Double-checking ${name(step.nodeId)}`
    : path.length > 1 ? `${name(path[1])} builds on ${name(path[0])}.`
    : askId ? `Checking ${name(askId)}` : "Checks complete";
  const opened = state.root ? unlocks(graph, state.root, live) : [];
  const minutes = estimateMinutes(path.length ? path : state.root ? [state.root] : [], live);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
      <div className="grid gap-4 content-start min-w-0">
        <section aria-label="Diagnosis trail" className="grid min-w-0 gap-2">
          <p className="flex items-center gap-2 text-sm font-bold text-indigo" role="status">
            <Network size={17} className="shrink-0" aria-hidden />{caption}
          </p>
          <ol className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Concepts checked so far">
            {trace.map((id) => {
              const result = state.results[id];
              const root = id === state.root;
              const active = id === askId;
              const status = root ? "Root cause" : active ? step?.followUp ? "Confirming" : "Checking"
                : result === "understood" ? id === target ? "Understood" : "Ruled out"
                : result === "shaky" ? "Uncertain" : "Gap";
              const Icon = root ? Crosshair : active ? Search : result === "understood" ? CircleCheck : CircleHelp;
              return (
                <li key={id} aria-current={active ? "step" : undefined} className="trace-item min-w-0 border-l-2 pl-2" style={{ borderColor: active ? "var(--indigo)" : `var(--m-${RESULT_TO_MASTERY[result]})` }}>
                  <span className="block text-sm font-bold break-words">{name(id)}</span>
                  <span key={status} className={`inline-flex items-center gap-1 text-xs font-bold ${root ? "text-[#8a2443]" : active ? "text-indigo" : result === "understood" ? "text-[#24603a]" : "text-muted"}`}>
                    <Icon size={14} aria-hidden />{status}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        {saveFailed && <p role="status" className="text-sm text-muted">Couldn&apos;t save your progress just now. Your results on this page are still correct.</p>}
        {!state.done && step && (
          <>
            {error?.id === step.nodeId && (
              <div role="alert" className="rounded-2xl bg-m-gap/10 text-[#8a2443] p-4 font-semibold flex flex-wrap items-center gap-3">
                <AlertTriangle size={18} aria-hidden /> <span className="flex-1">{error.message}</span>
                <button className="btn btn-soft btn-sm" onClick={() => { setProgress(undefined); setError(null); setRetry((r) => r + 1); }}>Try again</button>
              </div>
            )}
            {error?.id === step.nodeId && !demoActions && <StudyBackup mapId={mapId} nodeId={step.nodeId} mode="diagnostic" />}
            {!diag[step.nodeId] ? (
              error?.id !== step.nodeId && (
                <AIWait phase={progress} label={`Getting a question on ${name(step.nodeId)}…`} />
              )
            ) : (
              <QuestionCard
                key={`${step.nodeId}-${step.followUp}`}
                label={step.followUp ? `${name(step.nodeId)} · one more, from a different angle` : `${name(step.nodeId)} · question ${state.tested + 1}`}
                question={step.followUp ? diag[step.nodeId].followUp : diag[step.nodeId].main}
                revealAnswer={false}
                onDone={answer}
              />
            )}
          </>
        )}

        {state.done && (
          <div className="grid gap-4">
            {summary ? (
              summary({ state, mastery: live, attempts: log.map(({ nodeId, r }) => ({ nodeId, correct: r.correct, confidence: r.confidence })) })
            ) : state.root ? (
              <section className="reveal print-card p-6 sm:p-8 rotate-[-0.4deg]" aria-labelledby="root-h">
                <h2 id="root-h" className="font-display text-[clamp(34px,5vw,56px)] font-extrabold leading-none"><span className="block text-lg font-semibold text-muted tracking-normal mb-2">Your root cause is</span>{name(state.root)}</h2>
                <p className="mt-3 text-lg">
                  {state.root === target
                    ? `The trouble is in ${name(target)} itself, not further down.`
                    : `You're stuck on ${name(target)} because of a gap further down: ${name(state.root)}.`}
                </p>
                {opened.length > 0 && (
                  <p className="mt-2 text-muted">Fixing it unlocks <strong className="text-ink">{opened.length}</strong> {opened.length === 1 ? "concept" : "concepts"}{minutes ? `. About ${minutes} min to get back on track (rough estimate).` : "."}</p>
                )}
                {(notes[state.root] ?? []).length > 0 && (
                  <div className="mt-4 rounded-2xl bg-paper-2 p-4">
                    <p className="font-bold">What your answers suggest</p>
                    <ul className="mt-1 list-disc pl-5">{[...new Map((notes[state.root] ?? []).map((n) => [n.tag, n.text])).values()].map((t) => <li key={t}>{t}</li>)}</ul>
                  </div>
                )}
              </section>
            ) : out?.kind === "slip" ? (
              <section className="reveal print-card p-6 sm:p-8 rotate-[-0.4deg]" aria-labelledby="root-h">
                <h2 id="root-h" className="font-display text-[clamp(30px,4.4vw,48px)] font-extrabold leading-none"><span className="block text-lg font-semibold text-muted tracking-normal mb-2">Most likely weak spot, not confirmed</span>{name(out.nodeId)}</h2>
                <p className="mt-3 text-lg">You got one question on {name(out.nodeId)} wrong and the next one right, and everything Backtrack checked underneath it held up. That looks like a slip rather than a missing foundation. A short lesson is the quickest way to find out.</p>
              </section>
            ) : out?.kind === "unsure" ? (
              <section className="reveal card p-6" aria-labelledby="root-h">
                <h2 id="root-h" className="text-2xl font-extrabold">No gap found, but you weren&apos;t sure</h2>
                <p className="mt-2">Every answer was right, but you weren&apos;t sure about {out.nodeIds.map(name).join(", ")}. That&apos;s uncertainty, not a weakness Backtrack can confirm. Explaining it in your own words is a quick way to check.</p>
              </section>
            ) : (
              <section className="reveal card p-6" aria-labelledby="root-h">
                <h2 id="root-h" className="text-2xl font-extrabold">No gap found</h2>
                <p className="mt-2">You answered {name(target)} correctly and confidently. If it still feels hard, try Teach-Back to explain it in your own words.</p>
              </section>
            )}

            {state.confidentMisconceptions.length > 0 && (
              <div className="rounded-2xl border-2 border-m-gap/40 bg-m-gap/5 p-4">
                <p className="font-bold flex items-center gap-2"><AlertTriangle size={18} className="text-m-gap" aria-hidden /> You were sure, but wrong, about {state.confidentMisconceptions.map(name).join(", ")}</p>
                <p className="text-sm text-muted mt-1">Confident mistakes are the most important to fix: they feel right, so they don&apos;t get questioned.</p>
              </div>
            )}

            {log.length > 0 && (
              <details className="card p-5">
                <summary className="cursor-pointer font-extrabold text-lg min-h-11 flex items-center">Check your answers ({log.filter((x) => x.r.correct).length} of {log.length} right)</summary>
                <ol className="mt-3 grid gap-4">
                  {log.map(({ nodeId, q, r }, i) => (
                    <li key={i} className="grid gap-1">
                      <p className="text-sm font-bold text-muted">{name(nodeId)}</p>
                      <p className="font-semibold whitespace-pre-line">{q.prompt}</p>
                      <p className={r.correct ? "text-[#24603a] font-semibold" : "text-[#8a2443] font-semibold"}>
                        {r.correct ? "✓" : "✗"} You chose: {r.chosen.text}{r.confidence === "sure" ? " (sure)" : r.confidence === "guess" ? " (guessing)" : " (not sure)"}
                      </p>
                      {!r.correct && <p>Answer: <strong>{q.options.find((o) => o.correct)?.text}</strong>{r.chosen.misconception ? <span className="text-muted"> · Your choice usually comes from thinking: {r.chosen.misconception}</span> : null}</p>}
                      <p className="text-muted text-sm">{q.explanation}</p>
                    </li>
                  ))}
                </ol>
              </details>
            )}

            {onComplete && (focus || !demoActions) ? (
              <button
                className="btn btn-primary justify-self-start"
                onClick={() =>
                  onComplete({
                    target,
                    focus,
                    root: state.root,
                    rootName: state.root ? name(state.root) : null,
                    confident: state.confidentMisconceptions.map(name),
                    kind: out?.kind ?? "clear",
                    why: focus ? [...new Set((notes[focus] ?? []).map((n) => n.text).filter(Boolean))] : [],
                  }, live)
                }
              >
                {continueLabel ? continueLabel(focus ? name(focus) : null) : "Continue"}
              </button>
            ) : (
            <>
            {path.length > 1 && (
              <section className="card p-5" aria-labelledby="path-h">
                <h3 id="path-h" className="text-xl font-extrabold">Your way back</h3>
                <ol className="mt-3 flex flex-wrap items-center gap-2">
                  {path.map((id, i) => (
                    <li key={id} className="flex items-center gap-2">
                      {demoActions ? (
                        <span className="chip min-h-10 px-3"><span className="dot" style={{ background: `var(--m-${live[id] ?? "untested"})` }} aria-hidden /> {i + 1}. {name(id)}</span>
                      ) : (
                        <Link href={`/app/map/${mapId}/lesson?node=${encodeURIComponent(id)}&target=${encodeURIComponent(target)}`} className="chip min-h-10 px-3">
                          <span className="dot" style={{ background: `var(--m-${live[id] ?? "untested"})` }} aria-hidden /> {i + 1}. {name(id)}
                        </Link>
                      )}
                      {i < path.length - 1 && <span aria-hidden>→</span>}
                    </li>
                  ))}
                </ol>
                {!demoActions && <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/app/map/${mapId}?root=${encodeURIComponent(state.root!)}&target=${encodeURIComponent(target)}`} className="btn btn-ghost btn-sm"><Network size={16} aria-hidden /> See before and after on the map</Link>
                  <button
                    className="btn btn-ghost btn-sm"
                    disabled={planned}
                    onClick={async () => {
                      const today = new Date();
                      await createTodos(path.filter((id) => live[id] !== "green").map((id, i) => {
                        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
                        return { title: `Study ${name(id)}`, dueDate: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, subjectId };
                      }));
                      setPlanned(true);
                    }}
                  >
                    <CalendarPlus size={16} aria-hidden /> {planned ? "Added to your planner" : "Add to my planner"}
                  </button>
                </div>}
              </section>
            )}

            {demoActions ? demoActions : state.root ? (
              <NextStepBar mapId={mapId} step={nextStepAfter({ kind: "rootcause", root: state.root })} nodeName={name(state.root)} target={target} note="A short lesson built from your own notes." />
            ) : out?.kind === "slip" ? (
              <NextStepBar mapId={mapId} step={{ feature: "lesson", nodeId: out.nodeId }} nodeName={name(out.nodeId)} target={target} note="A short lesson built from your own notes, with three quick checks." />
            ) : (
              <NextStepBar mapId={mapId} step={{ feature: "teachback", nodeId: out?.kind === "unsure" ? out.nodeIds[0] : target }} nodeName={name(out?.kind === "unsure" ? out.nodeIds[0] : target)} />
            )}
            {allowRestart && <button className="btn btn-ghost justify-self-start" onClick={() => { loaded.current.clear(); setDiag({}); setNotes({}); setLog([]); setState(null); setTarget(null); }}>
              <Search size={16} aria-hidden /> Diagnose something else
            </button>}
            </>
            )}
          </div>
        )}
      </div>

      <div className="hidden lg:block">
        <div className="sticky top-6">
          {wide && <Map3D handleRef={handle} nodes={graph.nodes} links={graph.links} mastery={live} selectedId={tracking} follow={tracking} highlight={path.length ? path : trace} height={460} />}
          <p className="mt-2 text-sm text-muted">{state.done ? "The map shows what your answers confirmed." : "The ring follows each check. Mint lines trace the route back to your topic."}</p>
        </div>
      </div>
    </div>
  );
}
