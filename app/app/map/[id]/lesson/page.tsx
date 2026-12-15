import type { Metadata } from "next";
import { LearnPage } from "@/components/learn/LearnPage";
import { LessonView } from "@/components/learn/LessonView";

export const metadata: Metadata = { title: "Lesson" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ node?: string; target?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  return (
    <LearnPage mapId={id} nodeId={sp.node} feature="lesson" title="Lesson">
      {({ nodeName, nodeId }) => <LessonView mapId={id} nodeId={nodeId} nodeName={nodeName} target={sp.target ?? null} />}
    </LearnPage>
  );
}
