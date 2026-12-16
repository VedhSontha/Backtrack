import type { Metadata } from "next";
import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { PageHeader } from "@/components/shell/AppShell";
import { requireUser } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { createPilot } from "./actions";

export const metadata: Metadata = { title: "Pilot study" };

export default async function PilotsPage() {
  await requireUser("/app/pilot");
  const supabase = await createServerSupabase();
  const [{ data: pilots }, { data: maps }] = await Promise.all([
    supabase.from("pilots").select("id, title, code, status, created_at, pilot_runs(count)").order("created_at", { ascending: false }),
    supabase.from("maps").select("id, title, subjects(name)").order("created_at", { ascending: false }),
  ]);
  return (
    <>
      <PageHeader title="Pilot study" sub="Run a small, honest before/after test of Backtrack with a few students. Anonymous, with consent." />
      <div className="px-5 md:px-10 pb-12 grid gap-6 max-w-4xl">
        {(pilots ?? []).length > 0 && (
          <ul className="card divide-y divide-line">
            {pilots!.map((p) => (
              <li key={p.id}>
                <Link href={`/app/pilot/${p.id}`} className="flex flex-wrap items-center gap-3 px-5 py-4 hover:bg-paper-2">
                  <FlaskConical size={18} aria-hidden />
                  <span className="flex-1 font-bold">{p.title}</span>
                  <span className="font-mono text-sm">{p.code}</span>
                  <span className="chip">{p.status}</span>
                  <span className="text-sm text-muted">{(p.pilot_runs as unknown as { count: number }[])[0]?.count ?? 0} participants</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <section className="card p-6 grid gap-4" aria-labelledby="new-h">
          <h2 id="new-h" className="text-xl font-extrabold">New pilot</h2>
          {(maps ?? []).length === 0 ? (
            <p className="text-muted">Build a concept map first: add a subject, upload notes and press Build map. The pilot uses that map.</p>
          ) : (
            <form action={createPilot} className="grid gap-3 max-w-lg">
              <label className="grid gap-1.5 font-semibold">Which map?
                <select name="mapId" className="field font-normal" required>
                  {maps!.map((m) => <option key={m.id} value={m.id}>{(m.subjects as unknown as { name: string } | null)?.name ?? ""} · {m.title}</option>)}
                </select>
              </label>
              <label className="grid gap-1.5 font-semibold">Title participants will see
                <input name="title" className="field font-normal" placeholder="e.g. Straight lines and slope" maxLength={80} />
              </label>
              <p className="text-sm text-muted">
                <strong className="text-ink">What participants get:</strong> each one gets a private copy of this map and of the text Backtrack extracted from this subject&apos;s notes, so their lessons can quote it. They never get your PDF files. Only use notes you&apos;re allowed to share with them.
              </p>
              <label className="flex items-start gap-2 text-sm font-semibold">
                <input type="checkbox" name="shareOk" required className="mt-1 size-4 accent-[var(--ink)]" />
                I&apos;m allowed to share this subject&apos;s notes with the participants.
              </label>
              <button className="btn btn-primary justify-self-start">Create pilot</button>
            </form>
          )}
        </section>
        <section className="text-sm text-muted grid gap-1">
          <p><strong className="text-ink">How it works:</strong> each participant joins with a code as an anonymous guest (P1, P2…), takes Quiz A, does Root Cause on their weakest concept, a lesson and Teach-Back, then takes the matched Quiz B and says whether the diagnosis was right.</p>
          <p>Quizzes are multiple choice and marked automatically, never by AI. Every run is shown, including ones that didn&apos;t improve.</p>
        </section>
      </div>
    </>
  );
}
