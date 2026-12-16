import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { PILOT_COLS, RUN_COLS, type PilotRow, type RunRow } from "@/lib/db/pilot";
import { PilotControls } from "@/components/pilot/PilotControls";
import { TestEditor } from "@/components/pilot/TestEditor";
import { PilotResults } from "@/components/pilot/PilotResults";
import type { MapNode } from "@/lib/graph/types";
import { mapDraft } from "@/lib/pilot-draft";

export const metadata: Metadata = { title: "Pilot" };
// draftTests is a Gemini server action invoked from this page.
export const maxDuration = 300;

export default async function PilotDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(`/app/pilot/${id}`);
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("pilots").select(PILOT_COLS).eq("id", id).maybeSingle();
  if (!data) notFound();
  const pilot = data as PilotRow;
  const [{ data: map }, { data: runs }] = await Promise.all([
    supabase.from("maps").select("nodes").eq("id", pilot.map_id).maybeSingle(),
    supabase.from("pilot_runs").select(RUN_COLS).eq("pilot_id", id).order("created_at"),
  ]);
  const names = Object.fromEntries(((map?.nodes ?? []) as MapNode[]).map((n) => [n.id, n.name]));
  return (
    <div className="px-5 md:px-10 pt-6 pb-12 grid gap-6 max-w-6xl">
      <div>
        <Link href="/app/pilot" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted min-h-11"><ArrowLeft size={16} aria-hidden /> All pilots</Link>
        <h1 className="text-[clamp(28px,4vw,44px)] font-extrabold leading-tight">{pilot.title}</h1>
      </div>
      <section className="card p-6"><PilotControls pilotId={pilot.id} code={pilot.code} status={pilot.status} /></section>
      <section className="card p-6 grid gap-3" aria-labelledby="res-h">
        <h2 id="res-h" className="text-xl font-extrabold">Results</h2>
        <PilotResults title={pilot.title} runs={(runs ?? []) as RunRow[]} />
      </section>
      <section className="card p-6 grid gap-3" aria-labelledby="q-h">
        <h2 id="q-h" className="text-xl font-extrabold">Quizzes</h2>
        <TestEditor pilotId={pilot.id} a={pilot.test_a} b={pilot.test_b} names={names} locked={pilot.status !== "draft"}
          instant={pilot.status === "draft" ? mapDraft((map?.nodes ?? []) as MapNode[], pilot.id) : null} />
      </section>
    </div>
  );
}
