"use client";

import { useState } from "react";
import { LessonView } from "@/components/learn/LessonView";
import { TeachBack } from "@/components/learn/TeachBack";
import { FindTheFlaw } from "@/components/learn/FindTheFlaw";
import { ReviewRunner } from "@/components/learn/ReviewRunner";

// Development-only preview of the learning screens with sample data (no AI, nothing saved).
const opt = (text: string, correct: boolean, tag = "") => ({ text, correct, misconceptionTag: tag, misconception: tag ? `Believes ${tag.replace(/-/g, " ")}.` : "" });
const check = (n: number) => ({ prompt: `Sample check ${n}: what is the slope from (0,0) to (2,6)?`, explanation: "rise/run = 6/2 = 3", options: [opt("3", true), opt("1/3", false, "run-over-rise"), opt("6", false, "rise-only")] });
const lesson = {
  keyIdea: "Slope is how much y changes for each 1 step in x: rise divided by run.",
  explanation: "You already know how to read points on a graph.\n\nPick two points. The rise is how far up you go; the run is how far across. Slope = rise / run.",
  workedExample: "Points (1, 2) and (3, 8)\nRise = 8 - 2 = 6\nRun = 3 - 1 = 2\nSlope = 6 / 2 = 3",
  cites: [3],
  check: [check(1), check(2), check(3)],
};

const loadSample = async () => lesson;
const loadReview = async () => check(1);
const due = [
  { mapId: "demo", nodeId: "slope", name: "Slope", mapTitle: "Calculus", step: 0 },
  { mapId: "demo", nodeId: "fractions", name: "Fractions", mapTitle: "Calculus", step: 2 },
];

export default function DevLearn() {
  const [tab, setTab] = useState<"lesson" | "teach" | "flaw" | "review">("lesson");
  if (process.env.NODE_ENV === "production") return null;
  return (
    <main id="main" className="p-6 bg-paper min-h-dvh grid gap-4 content-start">
      <div className="flex flex-wrap gap-2">{(["lesson", "teach", "flaw", "review"] as const).map((t) => <button key={t} className={`btn btn-sm ${tab === t ? "btn-primary" : "btn-soft"}`} onClick={() => setTab(t)}>{t}</button>)}</div>
      {tab === "lesson" && <LessonView mapId="demo" nodeId="slope" nodeName="Slope" persist={false} load={loadSample} />}
      {tab === "teach" && (
        <TeachBack
          mapId="demo" nodeId="slope" nodeName="Slope" persist={false}
          concepts={[{ id: "slope", name: "Slope" }, { id: "fractions", name: "Fractions" }, { id: "reading-graphs", name: "Reading graphs" }, { id: "limits", name: "Limits" }]}
          call={async ({ turns, finish }) => {
            await new Promise((r) => setTimeout(r, 300));
            if (finish) return { report: { good: ["Slope is rise over run"], skipped: ["What a negative slope means"], wrong: [{ claim: "Slope is run over rise", fix: "It's rise over run: vertical change divided by horizontal change.", misconceptionTag: "run-over-rise", page: 3 }], verdict: "partial" as const, summary: "You have the core idea; one mix-up to fix." } };
            return { reply: turns.length < 3 ? "Wait, why do you divide by the run and not the rise?" : "What would a negative slope look like?" };
          }}
        />
      )}
      {tab === "review" && <ReviewRunner due={due} load={loadReview} persist={false} />}
      {tab === "flaw" && (
        <FindTheFlaw
          mapId="demo" nodeId="slope" nodeName="Slope" persist={false} target="chain-rule" targetName="Chain rule" opens={["Rate of change", "Secant lines", "Tangent lines"]}
          api={{
            create: async () => ({ roundId: "r1", problem: "Find the slope of the line through (2, 3) and (6, 11).", flawCount: 1, steps: [{ id: "s1", text: "Rise = 11 - 3 = 8" }, { id: "s2", text: "Run = 6 - 2 = 4" }, { id: "s3", text: "Slope = run / rise = 4 / 8" }, { id: "s4", text: "Slope = 0.5" }] }),
            grade: async (_r, picked) => ({ hits: picked.filter((p) => p === "s3"), misses: picked.includes("s3") ? [] : ["s3"], falsePicks: picked.filter((p) => p !== "s3"), passed: picked.length === 1 && picked[0] === "s3", fixes: [{ id: "s3", text: "", misconceptionTag: "run-over-rise", misconception: "Slope is run divided by rise.", fix: "Slope = rise / run = 8 / 4 = 2" }] }),
          }}
        />
      )}
    </main>
  );
}
