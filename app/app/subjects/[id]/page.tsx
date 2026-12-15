import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Network } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { subjectProgress } from "@/lib/progress";
import type { EventRow, MapRow, MaterialRow, TopicRow } from "@/lib/db/types";
import type { Mastery } from "@/lib/graph/types";
import { TopicList } from "@/components/subjects/TopicList";
import { SubjectIcon } from "@/components/subjects/SubjectIcon";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SubjectMenu } from "@/components/subjects/SubjectMenu";
import { MaterialsPanel } from "@/components/upload/MaterialsPanel";
import { SubjectExams } from "@/components/planner/SubjectExams";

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
  const topicRows = (topics ?? []) as TopicRow[];
  const p = subjectProgress(topicRows, map ? map.nodes.map((n) => mastery[n.id] ?? "untested") : []);

  return (
    <div className="px-5 md:px-10 pt-6">
      <Link href="/app/subjects" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted min-h-11">
        <ArrowLeft size={16} aria-hidden /> All subjects
      </Link>
      <header className="mt-2 flex flex-wrap items-center gap-4">
        <span className="grid place-items-center size-14 rounded-2xl text-white shrink-0" style={{ background: subject.color }}>
          <SubjectIcon icon={subject.icon} size={26} />
        </span>
        <div className="flex-1 min-w-0">
          <h1 className="text-[clamp(30px,4vw,46px)] font-extrabold truncate">{subject.name}</h1>
          <p className="text-muted">
            {p.total ? `${p.done} of ${p.total} topics done` : "No topics yet"}
            {map ? ` · ${p.masteredPct}% of the map understood` : ""}
          </p>
        </div>
        <ProgressBar pct={p.pct} color={subject.color} label="Topics done" wide />
        <SubjectMenu subjectId={subject.id} name={subject.name} published={subject.published} hasMap={Boolean(map)} />
      </header>

      <div className="mt-8 grid gap-8 xl:grid-cols-[1.2fr_1fr]">
        <section aria-labelledby="topics-h">
          <h2 id="topics-h" className="text-2xl font-extrabold mb-3">Topics</h2>
          <TopicList subjectId={subject.id} topics={topicRows} mastery={mastery} />
        </section>
        <div className="grid gap-8 content-start">
          <section aria-labelledby="map-h" className="card p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 id="map-h" className="text-2xl font-extrabold">Materials &amp; map</h2>
              {map && (
                <Link href={`/app/map/${map.id}`} className="btn btn-primary btn-sm">
                  <Network size={17} aria-hidden /> Open map
                </Link>
              )}
            </div>
            <MaterialsPanel subjectId={subject.id} materials={(materials ?? []) as MaterialRow[]} hasMap={Boolean(map)} topicTitles={topicRows.map((t) => t.title)} />
          </section>
          <section aria-labelledby="exams-h" className="card p-5">
            <h2 id="exams-h" className="text-2xl font-extrabold mb-3">Exams &amp; quizzes</h2>
            <SubjectExams subjectId={subject.id} subjectName={subject.name} events={(events ?? []) as EventRow[]} />
          </section>
        </div>
      </div>
    </div>
  );
}
