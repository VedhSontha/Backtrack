import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { isoDaysAgo, nextExams } from "@/lib/planner";
import { subjectProgress } from "@/lib/progress";
import type { EventRow, TodoRow, MapRow, MasteryRow } from "@/lib/db/types";
import { Countdown, LocalDay } from "@/components/planner/Countdown";
import { SubjectIcon } from "@/components/subjects/SubjectIcon";
import { TodayTodos } from "@/components/dashboard/TodayTodos";
import { GuestBanner } from "@/components/dashboard/GuestBanner";
import { loadDueReviews } from "@/lib/db/reviews";
import { studyFocus } from "@/lib/focus";
import { NextMoveHero, type HeroMap } from "@/components/dashboard/NextMoveHero";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const user = await requireUser("/app");
  const supabase = await createServerSupabase();
  const [{ data: subjects }, { data: events }, { data: todos }, due] = await Promise.all([
    supabase.from("subjects").select("id, name, color, icon, topics(status), maps(id, created_at)").order("created_at"),
    supabase.from("events").select("id, subject_id, kind, title, starts_at").gte("starts_at", isoDaysAgo(1)).order("starts_at").limit(20),
    supabase.from("todos").select("id, title, due_date, subject_id, topic_id, done, created_at").eq("done", false).order("due_date", { nullsFirst: false }).limit(8),
    loadDueReviews(),
  ]);
  const subs = subjects ?? [];
  const exams = nextExams((events ?? []) as EventRow[], new Date(), 3);
  const next = exams[0];
  const ids = subs.flatMap((s) => [...s.maps].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 1).map((m) => m.id));
  const { data: current, error } = ids.length
    ? await supabase.from("maps").select("id, subject_id, title, nodes, links, mastery(node_id, state, review_due)").in("id", ids).order("created_at", { ascending: false })
    : { data: [], error: null };
  if (error) throw error;
  type Current = Pick<MapRow, "id" | "subject_id" | "title" | "nodes" | "links"> & {
    mastery: (Pick<MasteryRow, "node_id" | "state"> & { review_due: string | null })[];
  };
  const maps = (current ?? []) as Current[];
  const { map, move } = studyFocus<HeroMap>(maps.map((m) => ({
    id: m.id, title: m.title, subjectName: subs.find((s) => s.id === m.subject_id)?.name ?? "",
    graph: { nodes: m.nodes, links: m.links },
    mastery: Object.fromEntries(m.mastery.map((r) => [r.node_id, r.state])),
  })));
  const upcoming = maps.flatMap((m) => m.mastery.flatMap((r) => {
    const name = m.nodes.find((n) => n.id === r.node_id)?.name;
    return r.review_due && name ? [{ name, iso: r.review_due }] : [];
  })).sort((a, b) => Date.parse(a.iso) - Date.parse(b.iso))[0];

  return (
    <>
      {user.isGuest && (
        <div className="px-5 md:px-10 pt-5">
          <GuestBanner />
        </div>
      )}
      <NextMoveHero map={map} move={move} due={due.map((r) => r.name)} upcoming={upcoming} subject={subs.at(-1)?.id} />

      <div className="px-5 md:px-10 pb-12">

        <div className="mt-10 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <section aria-labelledby="subj-h">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="subj-h" className="text-2xl font-extrabold">Your subjects</h2>
              <Link href="/app/subjects" className="text-sm font-bold underline underline-offset-4 min-h-11 inline-flex items-center">Manage</Link>
            </div>
            {subs.length === 0 ? (
              <p className="mt-4 border-t border-line pt-4 text-muted">Start with one class and a chapter you find difficult. Your maps and topic checklists will appear here.</p>
            ) : (
              <ul className="mt-3 border-t border-line divide-y divide-line">
                {subs.map((s) => {
                  const p = subjectProgress((s.topics as { status: string }[]) ?? []);
                  const hasMap = ((s.maps as { id: string }[]) ?? []).length > 0;
                  return (
                    <li key={s.id}>
                      <Link href={`/app/subjects/${s.id}`} className="group flex items-center gap-4 py-4 min-h-16">
                        <span className="grid place-items-center size-10 rounded-lg text-white shrink-0" style={{ background: s.color }}><SubjectIcon icon={s.icon} size={18} /></span>
                        <span className="flex-1 min-w-0">
                          <span className="block font-display text-lg font-extrabold truncate group-hover:underline underline-offset-4">{s.name}</span>
                          <span className="block text-sm text-muted">{p.total ? `${p.done} of ${p.total} topics done` : "No topics yet"}{hasMap ? " · has a map" : ""}</span>
                        </span>
                        <span className="hidden sm:block w-28 h-1.5 rounded-full bg-paper-2 overflow-hidden" aria-hidden>
                          <span className="progress-enter block h-full rounded-full" style={{ width: `${p.pct}%`, background: s.color }} />
                        </span>
                        <ArrowRight size={18} className="text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="soon-h">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="soon-h" className="text-2xl font-extrabold">Coming up</h2>
              <Link href="/app/planner" className="text-sm font-bold underline underline-offset-4 min-h-11 inline-flex items-center">Planner</Link>
            </div>
            <div className="mt-3 border-t border-line pt-4">
              {next ? (
                <p className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block font-bold truncate">{next.title}</span>
                    <span className="block text-sm text-muted capitalize">{next.kind} · <LocalDay iso={next.starts_at} /></span>
                  </span>
                  <Countdown iso={next.starts_at} className="font-display text-3xl font-extrabold text-plum shrink-0" />
                </p>
              ) : (
                <p className="text-muted">
                  No exams on the calendar.{" "}
                  <Link href="/app/planner" className="font-bold text-ink underline underline-offset-4 inline-flex items-center gap-1 min-h-11"><CalendarDays size={15} aria-hidden /> Add one</Link>
                </p>
              )}
              {exams.length > 1 && (
                <ul className="mt-2 grid gap-1 text-sm text-muted">
                  {exams.slice(1).map((e) => (
                    <li key={e.id} className="flex justify-between gap-2"><span className="truncate">{e.title}</span><Countdown iso={e.starts_at} /></li>
                  ))}
                </ul>
              )}
            </div>
            <div className="mt-6">
              <TodayTodos todos={(todos ?? []) as TodoRow[]} subjects={subs.map((s) => ({ id: s.id, name: s.name, color: s.color }))} />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
