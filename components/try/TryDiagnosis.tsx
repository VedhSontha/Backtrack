"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RootCauseRunner } from "@/components/learn/RootCauseRunner";
import { demoGraph } from "@/lib/demo/calculus";
import { demoQuestions } from "@/lib/demo/questions";
import { tidyMCQ } from "@/lib/rootcause/mcq";

async function loadSample(_mapId: string, nodeId: string) {
  const d = demoQuestions[nodeId];
  // A short pause so it feels like the real thing without pretending to be slow.
  await new Promise((r) => setTimeout(r, 250));
  return { main: tidyMCQ(d.main, `try:${nodeId}:m`)!, followUp: tidyMCQ(d.followUp, `try:${nodeId}:f`)!, repeatTags: [] };
}

export function TryDiagnosis() {
  return (
    <RootCauseRunner
      mapId="sample"
      subjectId=""
      graph={demoGraph}
      mastery={{}}
      recentGreen={[]}
      initialTarget={null}
      loadQuestions={loadSample}
      persist={false}
      demoActions={
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-plum text-paper p-4 sm:p-5">
          <div className="flex-1 min-w-52">
            <p className="text-sm font-bold uppercase tracking-wider text-[#d9ccbd]">Next step</p>
            <p className="font-display text-xl font-extrabold">Do this with your own notes</p>
            <p className="text-sm text-[#d9ccbd] mt-0.5">Upload a PDF and Rootmap builds your map, then teaches the missing piece from your own pages. No sign-up needed.</p>
          </div>
          <Link href="/login" className="btn btn-primary">Start free <ArrowRight size={18} aria-hidden /></Link>
        </div>
      }
    />
  );
}
