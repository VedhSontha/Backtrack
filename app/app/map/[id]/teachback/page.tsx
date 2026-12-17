import type { Metadata } from "next";
import { LearnPage } from "@/components/learn/LearnPage";
import { TeachBack } from "@/components/learn/TeachBack";

export const metadata: Metadata = { title: "Teach-Back" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ node?: string; target?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  return (
    <LearnPage mapId={id} nodeId={sp.node} feature="teachback" title="Teach-Back">
      {({ nodeName, nodeId, concepts }) => <TeachBack mapId={id} nodeId={nodeId} nodeName={nodeName} concepts={concepts} target={sp.target ?? null} />}
    </LearnPage>
  );
}
