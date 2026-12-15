import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import type { EventRow, MapRow, MaterialRow, TopicRow } from "@/lib/db/types";
import type { Mastery } from "@/lib/graph/types";
import { SubjectView } from "@/components/subjects/SubjectView";

export const metadata: Metadata = { title: "Subject" };

export default async function SubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(`/app/subjects/${id}`);
  const supabase = await createServerSupabase();

  const [{ data: subject }, { data: topics }, { data: materials }, { data: maps }, { data: events }] = await Promise.all([
    supabase.from("subjects").select("id, name, color, icon, published").eq("id", id).maybeSingle(),
    supabase.from("topics").select("id, subject_id, title, status, position, notes, node_id").eq("subject_id", id).order("position"),
    supabase.from("materials").select("id, subject_id, filename, pages, created_at").eq("subject_id", id).order("created_at"),
    supabase.from("maps").select("id, subject_id, title, nodes, links, created_at").eq("subject_id", id).order("created_at", { ascending: false }).limit(1),
    supabase.from("events").select("id, subject_id, kind, title, starts_at").eq("subject_id", id).order("starts_at"),
  ]);
  if (!subject) notFound();

  const map = (maps?.[0] as MapRow | undefined) ?? null;
  let mastery: Record<string, Mastery> = {};
  if (map) {
    const { data: m } = await supabase.from("mastery").select("node_id, state").eq("map_id", map.id);
    mastery = Object.fromEntries((m ?? []).map((r) => [r.node_id, r.state as Mastery]));
  }

  return <SubjectView subject={subject} topics={(topics ?? []) as TopicRow[]} materials={(materials ?? []) as MaterialRow[]} map={map} mastery={mastery} events={(events ?? []) as EventRow[]} />;
}
