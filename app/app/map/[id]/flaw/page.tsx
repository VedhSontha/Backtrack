import type { Metadata } from "next";
import { LearnPage } from "@/components/learn/LearnPage";
import { FindTheFlaw } from "@/components/learn/FindTheFlaw";

export const metadata: Metadata = { title: "Find the Flaw" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ node?: string; target?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  return (
    <LearnPage mapId={id} nodeId={sp.node} feature="flaw" title="Find the Flaw" target={sp.target}>
      {({ nodeName, nodeId, targetName, opens }) => <FindTheFlaw mapId={id} nodeId={nodeId} nodeName={nodeName} target={targetName ? sp.target ?? null : null} targetName={targetName} opens={opens} />}
    </LearnPage>
  );
}
