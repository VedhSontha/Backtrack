import { notFound } from "next/navigation";
import { NextMoveHero } from "@/components/dashboard/NextMoveHero";
import { demoGraph, demoMastery } from "@/lib/demo/calculus";
import { nextMove } from "@/lib/focus";
import { LearnHeader } from "@/components/learn/LearnHeader";

// Development-only preview of the dashboard's opening screen with the sample map.
export default function DevDashboard() {
  if (process.env.NODE_ENV === "production") notFound();
  const map = { id: "sample", title: "Differential calculus", subjectName: "Maths", graph: demoGraph, mastery: demoMastery };
  return (
    <main id="main" className="min-h-dvh bg-paper">
      <NextMoveHero map={map} move={nextMove(map.graph, map.mastery)} greeting="Good evening" />
      <LearnHeader mapId="sample" mapTitle="Differential calculus" kicker="Lesson" title="Fractions" status={<><span className="dot" style={{ background: "var(--m-gap)" }} aria-hidden /> Gap</>} step="lesson" targetName="Chain rule" />
      <NextMoveHero map={null} move={nextMove(null, {})} greeting="Good evening" />
    </main>
  );
}
