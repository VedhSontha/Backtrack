import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shell/AppShell";
import { AddSubjectButton } from "@/components/subjects/AddSubjectDialog";
import { SubjectIcon } from "@/components/subjects/SubjectIcon";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { createServerSupabase } from "@/lib/supabase/server";
import { subjectProgress } from "@/lib/progress";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Subjects" };

export default async function SubjectsPage() {
  await requireUser("/app/subjects");
  const supabase = await createServerSupabase();
  const { data: subjects } = await supabase
    .from("subjects")
    .select("id, name, color, icon, published, topics(status), maps(id)")
    .order("created_at", { ascending: true });

  const list = subjects ?? [];

  return (
    <>
      <PageHeader
        title="Subjects"
        sub="Each subject holds its topics, your study materials and its concept map."
        action={<AddSubjectButton primary={list.length === 0} />}
      />
      <div className="px-5 md:px-10">
        {list.length === 0 ? (
          <div className="print-card max-w-xl p-8 mt-4 rotate-[-1deg]">
            <h2 className="text-2xl font-extrabold">Start with one subject</h2>
            <p className="mt-2 text-muted">
              Add the subject you&apos;re most worried about. Then add its topics, or drop in your notes and Backtrack will find them for you.
            </p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((s) => {
              const p = subjectProgress((s.topics as { status: string }[]) ?? []);
              const hasMap = ((s.maps as { id: string }[]) ?? []).length > 0;
              return (
                <li key={s.id}>
                  <Link href={`/app/subjects/${s.id}`} className="card flex items-center gap-4 p-5 h-full transition-transform hover:-translate-y-0.5">
                    <span className="grid place-items-center size-12 rounded-2xl shrink-0 text-white" style={{ background: s.color }}>
                      <SubjectIcon icon={s.icon} size={22} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-xl font-extrabold truncate">{s.name}</span>
                      <span className="block text-sm text-muted">
                        {p.total ? `${p.done} of ${p.total} topics done` : "No topics yet"}
                        {hasMap ? " · map ready" : ""}
                        {s.published ? " · shared" : ""}
                      </span>
                    </span>
                    <ProgressBar pct={p.pct} color={s.color} label={`${s.name} topics done`} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
