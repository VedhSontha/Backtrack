"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RootCauseRunner } from "@/components/learn/RootCauseRunner";
import { LessonView } from "@/components/learn/LessonView";
import { demoGraph } from "@/lib/demo/calculus";
import { demoLessons } from "@/lib/demo/lessons";
import { demoQuestions } from "@/lib/demo/questions";
import { tidyMCQ } from "@/lib/rootcause/mcq";

const pause = () => new Promise((r) => setTimeout(r, 250)); // feels like the real thing without pretending to be slow
const name = (id: string) => demoGraph.nodes.find((n) => n.id === id)?.name ?? id;

async function loadSample(_mapId: string, nodeId: string) {
  const d = demoQuestions[nodeId];
  await pause();
  return { main: tidyMCQ(d.main, `try:${nodeId}:m`)!, followUp: tidyMCQ(d.followUp, `try:${nodeId}:f`)!, repeatTags: [] };
}

// The retest leads with the other question on each concept, so the first thing asked is new.
async function loadRetest(_mapId: string, nodeId: string) {
  const d = demoQuestions[nodeId];
  await pause();
  return { main: tidyMCQ(d.followUp, `retry:${nodeId}:m`)!, followUp: tidyMCQ(d.main, `retry:${nodeId}:f`)!, repeatTags: [] };
}

async function loadLesson(_mapId: string, nodeId: string) {
  await pause();
  return demoLessons[nodeId];
}

type Stage = { kind: "diagnose" } | { kind: "lesson"; target: string; focus: string } | { kind: "retest"; target: string; focus: string };

const STEPS = ["Find the cause", "Learn it", "Try again"] as const;

function Steps({ at }: { at: number }) {
  return (
    <ol className="flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-label="Demo steps">
      {STEPS.map((s, i) => (
        <li key={s} className={i === at ? "font-bold text-ink" : "text-muted"} aria-current={i === at ? "step" : undefined}>
          {i < at ? "✓ " : `${i + 1}. `}{s}
        </li>
      ))}
    </ol>
  );
}

const startFree = (
  <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-card text-ink ring-1 ring-ink/10 p-4 sm:p-5">
    <div className="flex-1 min-w-52">
      <p className="font-display text-xl font-extrabold">Do this with your own notes</p>
      <p className="text-sm text-muted mt-0.5">Upload a PDF and Rootmap builds your map, then teaches the missing piece from your own pages. No sign-up needed.</p>
    </div>
    <Link href="/login" className="btn btn-primary">Start free <ArrowRight size={18} aria-hidden /></Link>
  </div>
);

/** The public demo: one full learning cycle on a sample map. Fixed questions, no AI calls, nothing saved. */
export function TryDiagnosis() {
  const [stage, setStage] = useState<Stage>({ kind: "diagnose" });
  const top = () => window.scrollTo({ top: 0, behavior: "smooth" });

  if (stage.kind === "lesson")
    return (
      <div className="grid gap-5">
        <Steps at={1} />
        <p className="max-w-2xl text-muted">A short lesson on {name(stage.focus)}, then two quick checks. With your own notes, the lesson is written from your pages and cites them.</p>
        <LessonView
          mapId="sample"
          nodeId={stage.focus}
          nodeName={name(stage.focus)}
          load={loadLesson}
          persist={false}
          onComplete={() => {
            setStage({ kind: "retest", target: stage.target, focus: stage.focus });
            top();
          }}
        />
      </div>
    );

  if (stage.kind === "retest")
    return (
      <div className="grid gap-5">
        <Steps at={2} />
        <p className="max-w-2xl text-muted">Now the same diagnosis on {name(stage.target)} again, leading with different questions. In the full app each retest gets fresh questions.</p>
        <RootCauseRunner
          key="retest"
          mapId="sample"
          subjectId=""
          graph={demoGraph}
          mastery={{}}
          recentGreen={[]}
          initialTarget={stage.target}
          loadQuestions={loadRetest}
          persist={false}
          allowRestart={false}
          demoActions={
            <div className="grid gap-3">
              {startFree}
              <button className="btn btn-ghost justify-self-start" onClick={() => setStage({ kind: "diagnose" })}>Start over with another topic</button>
            </div>
          }
        />
      </div>
    );

  return (
    <div className="grid gap-5">
      <Steps at={0} />
      <RootCauseRunner
        key="diagnose"
        mapId="sample"
        subjectId=""
        graph={demoGraph}
        mastery={{}}
        recentGreen={[]}
        initialTarget={null}
        loadQuestions={loadSample}
        persist={false}
        continueLabel={(f) => (f ? `Learn ${f} now` : "Continue")}
        onComplete={(r) => {
          if (!r.focus) return;
          setStage({ kind: "lesson", target: r.target, focus: r.focus });
          top();
        }}
        demoActions={startFree}
      />
    </div>
  );
}
