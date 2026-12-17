import Link from "next/link";
import { ArrowLeft, ChevronDown } from "lucide-react";
import type { EventRow, MapRow, MaterialRow, SubjectRow, TopicRow } from "@/lib/db/types";
import type { Mastery } from "@/lib/graph/types";
import { subjectProgress } from "@/lib/progress";
import { TopicList } from "@/components/subjects/TopicList";
import { SubjectIcon } from "@/components/subjects/SubjectIcon";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SubjectMenu } from "@/components/subjects/SubjectMenu";
import { MaterialsPanel } from "@/components/upload/MaterialsPanel";
import { SubjectExams } from "@/components/planner/SubjectExams";
import { SubjectMap } from "@/components/subjects/SubjectMap";

/** One subject: header, then the map (the study path), then notes, the topic checklist and exams. Pure layout, so it can be previewed with sample data. */
export function SubjectView({
  subject,
  topics,
  materials,
  map,
  mastery,
  events,
}: {
  subject: Pick<SubjectRow, "id" | "name" | "color" | "icon" | "published">;
  topics: TopicRow[];
  materials: MaterialRow[];
  map: MapRow | null;
  mastery: Record<string, Mastery>;
  events: EventRow[];
}) {
  const p = subjectProgress(topics, map ? map.nodes.map((n) => mastery[n.id] ?? "untested") : []);
  const notes = (
    <section aria-labelledby="notes-h" className="card p-4 sm:p-5 min-w-0">
      <h2 id="notes-h" className="text-2xl font-extrabold">{map ? "Your notes" : "Materials & map"}</h2>
      <MaterialsPanel subjectId={subject.id} materials={materials} hasMap={Boolean(map)} topicTitles={topics.map((t) => t.title)} />
    </section>
  );
  return (
    <div className="px-4 sm:px-5 md:px-10 pt-6 pb-12">
      <Link href="/app/subjects" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted min-h-11">
        <ArrowLeft size={16} aria-hidden /> All subjects
      </Link>
      <header className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto]">
        <span className="grid place-items-center size-12 sm:size-14 rounded-2xl text-white shrink-0" style={{ background: subject.color }}>
          <SubjectIcon icon={subject.icon} size={24} />
        </span>
        <div className="min-w-0">
          <h1 className="text-[clamp(26px,4vw,46px)] font-extrabold leading-tight break-words">{subject.name}</h1>
          <p className="text-muted">
            {p.total ? `${p.done} of ${p.total} topics done` : "No topics yet"}
            {map ? ` · ${p.masteredPct}% of the map understood` : ""}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 flex items-center justify-between gap-4">
          <ProgressBar pct={p.pct} color={subject.color} label="Topics done" wide />
          <span className="sm:hidden"><SubjectMenu subjectId={subject.id} name={subject.name} published={subject.published} hasMap={Boolean(map)} /></span>
        </div>
        <span className="hidden sm:block"><SubjectMenu subjectId={subject.id} name={subject.name} published={subject.published} hasMap={Boolean(map)} /></span>
      </header>

      {map && <SubjectMap mapId={map.id} title={map.title} graph={{ nodes: map.nodes, links: map.links }} mastery={mastery} />}

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 content-start">
          {!map && notes}
          {/* Personal checklist; folded away once a map exists, since the map is the study path. */}
          <details className="group card p-4 sm:p-5 min-w-0" open={!map}>
            <summary className="grid min-h-11 cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 [&::-webkit-details-marker]:hidden">
              <h2 id="topics-h" className="text-2xl font-extrabold">Your topics</h2>
              <ChevronDown size={22} aria-hidden className="row-span-2 shrink-0 transition-transform duration-200 group-open:rotate-180" />
              <span className="text-sm text-muted">{topics.length ? `${p.done} of ${p.total} done · ` : ""}Your own checklist and goals</span>
            </summary>
            <TopicList subjectId={subject.id} topics={topics} mastery={mastery} />
          </details>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 content-start">
          {map && notes}
          <section aria-labelledby="exams-h" className="card p-4 sm:p-5 min-w-0">
            <h2 id="exams-h" className="text-2xl font-extrabold mb-3">Exams &amp; quizzes</h2>
            <SubjectExams subjectId={subject.id} subjectName={subject.name} events={events} />
          </section>
        </div>
      </div>
    </div>
  );
}
