import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { loadLearning } from "@/lib/db/learning";
import { RootCauseRunner } from "@/components/learn/RootCauseRunner";

export const metadata: Metadata = { title: "Root Cause" };

export default async function RootCausePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ node?: string }> }) {
  const { id } = await params;
  const { node } = await searchParams;
  await requireUser(`/app/map/${id}/rootcause`);
  const data = await loadLearning(id);
  if (!data) notFound();
  return (
    <div className="px-5 md:px-10 pt-6 pb-12">
      <Link href={`/app/map/${id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted min-h-11"><ArrowLeft size={16} aria-hidden /> {data.map.title}</Link>
      <h1 className="text-[clamp(28px,4vw,44px)] font-extrabold mb-5">Root Cause</h1>
      <RootCauseRunner mapId={id} subjectId={data.map.subject_id} graph={{ nodes: data.map.nodes, links: data.map.links }} mastery={data.mastery} recentGreen={data.recentGreen} initialTarget={node ?? null} />
    </div>
  );
}
