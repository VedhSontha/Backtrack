import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, ScanSearch, Upload } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { isoDaysAgo, nextExams } from "@/lib/planner";
import { subjectProgress } from "@/lib/progress";
import type { EventRow, TodoRow } from "@/lib/db/types";
import { Countdown, formatDay } from "@/components/planner/Countdown";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { SubjectIcon } from "@/components/subjects/SubjectIcon";
import { TodayTodos } from "@/components/dashboard/TodayTodos";
import { GuestBanner } from "@/components/dashboard/GuestBanner";
import { ReviewsDue } from "@/components/dashboard/ReviewsDue";
import { loadDueReviews } from "@/lib/db/reviews";

export const metadata: Metadata = { title: "Dashboard" };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default async function Dashboard() {
  const user = await requireUser("/app");
  const supabase = await createServerSupabase();
  const [{ data: subjects }, { data: events }, { data: todos }, due] = await Promise.all([
    supabase.from("subjects").select("id, name, color, icon, topics(status), maps(id)").order("created_at"),
    supabase.from("events").select("id, subject_id, kind, title, starts_at").gte("starts_at", isoDaysAgo(1)).order("starts_at").limit(20),
    supabase.from("todos").select("id, title, due_date, subject_id, topic_id, done, created_at").eq("done", false).order("due_date", { nullsFirst: false }).limit(8),
    loadDueReviews(),
  ]);
  const subs = subjects ?? [];
  const exams = nextExams((events ?? []) as EventRow[], new Date(), 3);
  const next = exams[0];
  const firstName = user.isGuest ? "" : `, ${user.displayName.split(" ")[0]}`;

  return (
    <div className="px-5 md:px-10 pt-8 pb-12">
      {user.isGuest && <GuestBanner />}
      <header className="flex flex-wrap items-end gap-4 justify-between">
        <div>
          <p className="text-muted font-semibold">{greeting()}{firstName}</p>
          <h1 className="text-[clamp(34px,5vw,58px)] font-extrabold leading-none">What&apos;s holding you back?</h1>
        </div>
        <Link href="/app/xray" className="btn btn-primary">
          <ScanSearch size={18} aria-hidden /> X-ray a mistake
        </Link>
      </header>
      <ReviewsDue due={due} />

      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        <section aria-labelledby="next-h" className="lg:col-span-1 rounded-[var(--radius)] bg-forest text-paper p-6 relative overflow-clip isolate">
          <h2 id="next-h" className="text-sm font-bold uppercase tracking-wider text-[#cfe0d4]">Next exam</h2>
          {next ? (
            <>
              <Countdown iso={next.starts_at} className="block mt-2 font-display text-5xl font-extrabold text-sun" />
              <p className="mt-2 text-xl font-bold">{next.title}</p>
              <p className="text-[#cfe0d4] capitalize">{next.kind} · {formatDay(next.starts_at)}</p>
              {exams.length > 1 && (
                <ul className="mt-4 grid gap-1 text-sm text-[#cfe0d4]">
                  {exams.slice(1).map((e) => (
                    <li key={e.id} className="flex justify-between gap-2"><span className="truncate">{e.title}</span><Countdown iso={e.starts_at} /></li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <>
              <p className="mt-3 text-lg">No exams on the calendar yet.</p>
              <Link href="/app/planner" className="btn btn-ghost-dark btn-sm mt-4"><CalendarDays size={16} aria-hidden /> Add one</Link>
            </>
          )}
          <svg aria-hidden className="absolute -right-10 -bottom-10 -z-10 w-52 text-white/10" viewBox="0 0 100 100" fill="none" stroke="currentColor">
            {Array.from({ length: 6 }).map((_, i) => <circle key={i} cx="50" cy="50" r={10 + i * 8} />)}
          </svg>
        </section>

        <section aria-labelledby="todo-h" className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 id="todo-h" className="text-xl font-extrabold">To do</h2>
            <Link href="/app/planner" className="text-sm font-bold underline underline-offset-4 min-h-11 inline-flex items-center">Planner</Link>
          </div>
          <TodayTodos todos={(todos ?? []) as TodoRow[]} subjects={subs.map((s) => ({ id: s.id, name: s.name, color: s.color }))} />
        </section>
      </div>

      <section aria-labelledby="subj-h" className="mt-10">
        <div className="flex items-center justify-between">
          <h2 id="subj-h" className="text-2xl font-extrabold">Your subjects</h2>
          <Link href="/app/subjects" className="text-sm font-bold underline underline-offset-4 min-h-11 inline-flex items-center">All subjects</Link>
        </div>
        {subs.length === 0 ? (
          <div className="print-card mt-4 p-7 max-w-2xl rotate-[-0.6deg]">
            <h3 className="text-2xl font-extrabold">Start with your notes</h3>
            <p className="mt-2 text-muted">Add a subject, drop in a PDF of your notes, and Rootmap builds a 3D map of what you need to know first.</p>
            <Link href="/app/subjects" className="btn btn-primary mt-5"><Upload size={18} aria-hidden /> Add a subject</Link>
          </div>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {subs.map((s) => {
              const p = subjectProgress((s.topics as { status: string }[]) ?? []);
              const hasMap = ((s.maps as { id: string }[]) ?? []).length > 0;
              return (
                <li key={s.id}>
                  <Link href={`/app/subjects/${s.id}`} className="card p-5 flex flex-col gap-3 h-full hover:-translate-y-0.5 transition-transform">
                    <span className="flex items-center gap-3">
                      <span className="grid place-items-center size-10 rounded-xl text-white" style={{ background: s.color }}><SubjectIcon icon={s.icon} size={18} /></span>
                      <span className="font-display text-lg font-extrabold truncate flex-1">{s.name}</span>
                    </span>
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm text-muted">{p.total ? `${p.done}/${p.total} topics` : "No topics"}{hasMap ? " · map" : ""}</span>
                      <ProgressRing pct={p.pct} size={48} stroke={6} color={s.color} label={`${s.name} progress`} />
                    </span>
                    <span className="text-sm font-bold inline-flex items-center gap-1 mt-auto">Open <ArrowRight size={14} aria-hidden /></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
