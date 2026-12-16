import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { loadMap } from "@/lib/db/maps";
import { BackupChoice } from "@/components/ui/BackupChoice";
import { MapView } from "@/components/map/MapView";

export const metadata: Metadata = { title: "Concept map" };

export default async function MapPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string; root?: string; target?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  await requireUser(`/app/map/${id}`);
  const loaded = await loadMap(id);
  if (!loaded) notFound();
  const { map, mastery } = loaded;

  const supabase = await createServerSupabase();
  const [{ data: subject }, { data: topics }] = await Promise.all([
    supabase.from("subjects").select("id, name").eq("id", map.subject_id).maybeSingle(),
    supabase.from("topics").select("node_id, title").eq("subject_id", map.subject_id),
  ]);
  const have = new Set((topics ?? []).flatMap((t) => [t.node_id, t.title?.toLowerCase()]));
  const missing = map.nodes.filter((n) => !have.has(n.id) && !have.has(n.name.toLowerCase())).map((n) => n.id);

  return (
    <div className="px-5 md:px-10 pt-6 pb-12">
      <Link href={`/app/subjects/${map.subject_id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted min-h-11">
        <ArrowLeft size={16} aria-hidden /> {subject?.name ?? "Subject"}
      </Link>
      <h1 className="text-[clamp(28px,4vw,44px)] font-extrabold">{map.title}</h1>
      <p className="text-muted mb-5">{map.nodes.length} concepts · built from your notes</p>
      {map.title.startsWith("Starter map · ") && <p role="status" className="card p-4 mb-3">
        Built without AI. Links show mentions in your notes, so treat prerequisites and diagnoses as tentative. Rebuild from the subject page for an AI map.
      </p>}
      <div className="mb-3"><BackupChoice /></div>
      <MapView
        mapId={map.id}
        subjectId={map.subject_id}
        graph={{ nodes: map.nodes, links: map.links }}
        mastery={mastery}
        isNew={sp.new === "1"}
        missingTopicIds={missing}
        root={sp.root ?? null}
        target={sp.target ?? null}
      />
    </div>
  );
}
