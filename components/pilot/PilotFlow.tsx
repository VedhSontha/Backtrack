"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Graph, Mastery } from "@/lib/graph/types";
import type { Stage } from "@/lib/db/pilot";
import { RootCauseRunner } from "@/components/learn/RootCauseRunner";
import { LessonView } from "@/components/learn/LessonView";
import { TeachBack } from "@/components/learn/TeachBack";
import { finishDiagnosis, finishStep, submitFeedback, submitTest } from "@/app/pilot/[code]/actions";
import { PilotTest, type PublicQ } from "./PilotTest";

const STEPS: { stage: Stage; label: string }[] = [
  { stage: "pre", label: "Quiz 1" },
  { stage: "diagnose", label: "Diagnose" },
  { stage: "lesson", label: "Lesson" },
  { stage: "teach", label: "Teach-Back" },
  { stage: "post", label: "Quiz 2" },
  { stage: "feedback", label: "Feedback" },
];

export function PilotFlow(props: {
  code: string;
  label: string;
  stage: Stage;
  testA: PublicQ[];
  testB: PublicQ[];
  mapId: string;
  subjectId: string;
  graph: Graph;
  mastery: Record<string, Mastery>;
  target: string | null;
  focus: string | null;
}) {
  const router = useRouter();
  const { code, stage } = props;
  const done = () => router.refresh();
  const focusName = props.graph.nodes.find((n) => n.id === props.focus)?.name ?? "";
  const idx = STEPS.findIndex((s) => s.stage === stage);

  return (
    <div className="grid gap-6">
      <ol className="flex flex-wrap gap-2" aria-label="Study steps">
        {STEPS.map((s, i) => (
          <li key={s.stage} className={`chip ${i === idx ? "bg-mint font-bold" : i < idx ? "text-muted" : ""}`} aria-current={i === idx ? "step" : undefined}>
            {i < idx ? "✓ " : `${i + 1}. `}{s.label}
          </li>
        ))}
      </ol>

      {stage === "pre" && (
        <PilotTest title="Quiz 1" intro="Answer what you can. It's fine not to know: this shows where you're starting from. No feedback yet." questions={props.testA} onSubmit={async (p) => { await submitTest(code, "pre", p); done(); }} />
      )}
      {stage === "diagnose" && (
        <div className="grid gap-3">
          <p className="max-w-2xl text-muted">
            {props.target
              ? <>Backtrack will now ask a few questions to find <em>why</em> this topic is hard for you. Tap how sure you are each time; be honest, it helps the diagnosis.</>
              : <>You got every question in Quiz 1 right, so there&apos;s no obvious weak spot. Pick the topic that still feels hardest and Backtrack will check what&apos;s underneath it.</>}
          </p>
          <RootCauseRunner mapId={props.mapId} subjectId={props.subjectId} graph={props.graph} mastery={props.mastery} recentGreen={[]} initialTarget={props.target} onComplete={async (r) => { await finishDiagnosis(code, r); done(); }} />
        </div>
      )}
      {stage === "lesson" && props.focus && (
        <LessonView mapId={props.mapId} nodeId={props.focus} nodeName={focusName} onComplete={async () => { await finishStep(code, "lesson"); done(); }} />
      )}
      {stage === "teach" && props.focus && (
        <TeachBack mapId={props.mapId} nodeId={props.focus} nodeName={focusName} onComplete={async () => { await finishStep(code, "teach"); done(); }} />
      )}
      {stage === "post" && (
        <PilotTest title="Quiz 2" intro="Last quiz: different questions on the same ideas." questions={props.testB} onSubmit={async (p) => { await submitTest(code, "post", p); done(); }} />
      )}
      {stage === "feedback" && <FeedbackForm code={code} onDone={done} />}
    </div>
  );
}

function FeedbackForm({ code, onDone }: { code: string; onDone: () => void }) {
  const [diagnosis, setDiagnosis] = useState<"yes" | "partly" | "no" | null>(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form className="card p-6 grid gap-4 max-w-2xl" onSubmit={async (e) => { e.preventDefault(); if (!diagnosis) return; setBusy(true); await submitFeedback(code, { diagnosis, comment }); onDone(); }}>
      <fieldset className="grid gap-2">
        <legend className="font-display text-2xl font-extrabold mb-2">Was the diagnosis right?</legend>
        <p className="text-muted">Did Backtrack find the real reason this topic was hard for you?</p>
        <div className="flex flex-wrap gap-2">
          {(["yes", "partly", "no"] as const).map((d) => (
            <label key={d} className={`btn ${diagnosis === d ? "btn-primary" : "btn-soft"}`}>
              <input type="radio" name="diagnosis" className="sr-only" checked={diagnosis === d} onChange={() => setDiagnosis(d)} />
              {d === "yes" ? "Yes" : d === "partly" ? "Partly" : "No"}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="grid gap-1.5 font-semibold">
        Anything else? (optional, please don&apos;t include your name)
        <textarea className="field font-normal min-h-24" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} />
      </label>
      <button className="btn btn-primary justify-self-start" disabled={!diagnosis || busy}>{busy ? "Sending…" : "Finish"}</button>
    </form>
  );
}
