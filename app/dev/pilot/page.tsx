"use client";

import { PilotTest } from "@/components/pilot/PilotTest";
import { PilotResults } from "@/components/pilot/PilotResults";

// Development-only preview with made-up sample rows. Not real pilot data.
const sample = (label: string, pre: number, post: number | null, stage: string) => ({
  participant_label: label,
  pre: { correct: pre, total: 6, pct: Math.round((pre / 6) * 100) },
  post: post === null ? null : { correct: post, total: 6, pct: Math.round((post / 6) * 100) },
  root_name: "Slope",
  confident_misconceptions: label === "S1" ? ["Slope"] : [],
  feedback: post === null ? null : { diagnosis: "partly" as const, comment: "sample, comma" },
  completed_at: post === null ? null : "2026-12-17",
  stage,
});

export default function DevPilot() {
  if (process.env.NODE_ENV === "production") return null;
  return (
    <main id="main" className="p-6 bg-paper min-h-dvh grid gap-10">
      <PilotResults title="SAMPLE ONLY" runs={[sample("S1", 2, 5, "done"), sample("S2", 3, 3, "done"), sample("S3", 4, null, "lesson")]} />
      <PilotTest title="Quiz 1" intro="Sample." questions={[{ id: "a1", prompt: "Slope from (0,0) to (2,6)?", options: ["3", "1/3", "6", "2"] }, { id: "a2", prompt: "1/2 + 1/3 = ?", options: ["2/5", "5/6", "1/6", "2/6"] }]} onSubmit={async (p) => { (window as unknown as { __picks: unknown }).__picks = p; }} />
    </main>
  );
}
