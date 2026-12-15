import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { loadLearning } from "@/lib/db/learning";
import { RootCauseRunner } from "@/components/learn/RootCauseRunner";
import { LearnHeader } from "@/components/learn/LearnHeader";

export const metadata: Metadata = { title: "Root Cause" };

export default async function RootCausePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ node?: string; step?: string }> }) {
  const { id } = await params;
  const { node, step } = await searchParams;
  await requireUser(`/app/map/${id}/rootcause`);
  const data = await loadLearning(id);
  if (!data) notFound();
  return (
    <>
      <LearnHeader mapId={id} mapTitle={data.map.title} kicker={step === "retest" ? "Try it again" : "Root Cause"} title={node ? `Why ${data.map.nodes.find((n) => n.id === node)?.name ?? "this"} isn't clicking` : "What's holding you back?"} step={step === "retest" ? "retest" : "rootcause"} />
      <div className="px-5 md:px-10 pt-8 pb-12">
      <RootCauseRunner mapId={id} subjectId={data.map.subject_id} graph={{ nodes: data.map.nodes, links: data.map.links }} mastery={data.mastery} recentGreen={data.recentGreen} initialTarget={node ?? null} />
      </div>
    </>
  );
}
