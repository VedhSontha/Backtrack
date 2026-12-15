import type { Metadata } from "next";
import { LearnPage } from "@/components/learn/LearnPage";
import { FindTheFlaw } from "@/components/learn/FindTheFlaw";

export const metadata: Metadata = { title: "Find the Flaw" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ node?: string; target?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  return (
    <LearnPage mapId={id} nodeId={sp.node} feature="flaw" title="Find the Flaw">
      {({ nodeName, nodeId }) => <FindTheFlaw mapId={id} nodeId={nodeId} nodeName={nodeName} target={sp.target ?? null} />}
    </LearnPage>
  );
}
