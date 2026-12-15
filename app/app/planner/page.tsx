import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/AppShell";
import { PlannerView } from "@/components/planner/PlannerView";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import type { EventRow, TodoRow } from "@/lib/db/types";

export const metadata: Metadata = { title: "Planner" };

export default async function PlannerPage() {
  await requireUser("/app/planner");
  const supabase = await createServerSupabase();
  const [{ data: subjects }, { data: events }, { data: todos }] = await Promise.all([
    supabase.from("subjects").select("id, name, color").order("created_at"),
    supabase.from("events").select("id, subject_id, kind, title, starts_at").order("starts_at"),
    supabase.from("todos").select("id, title, due_date, subject_id, topic_id, done, created_at").order("done").order("due_date", { nullsFirst: false }).order("created_at"),
  ]);
  return (
    <>
      <PageHeader title="Planner" sub="Exam dates, quizzes and what to do next, in one place." />
      <div className="px-5 md:px-10">
        <PlannerView subjects={subjects ?? []} events={(events ?? []) as EventRow[]} todos={(todos ?? []) as TodoRow[]} />
      </div>
    </>
  );
}
