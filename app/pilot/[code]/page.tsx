import { BackupChoice } from "@/components/ui/BackupChoice";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { Wordmark } from "@/components/brand/Logo";
import { getSessionUser } from "@/lib/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { pilotByCode, publicTest, runFor } from "@/lib/db/pilot";
import { PilotFlow } from "@/components/pilot/PilotFlow";
import type { MapRow } from "@/lib/db/types";
import type { Mastery } from "@/lib/graph/types";
import { joinPilot } from "./actions";

export const metadata: Metadata = { title: "Backtrack study", robots: { index: false } };

function Shell({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <main id="main" className="min-h-dvh bg-paper">
      <header className="bg-sand text-ink px-5 md:px-10 py-4 flex items-center justify-between">
        <Wordmark />
        {label && <span className="chip bg-ink/5 text-ink">You are {label}</span>}
      </header>
      <div className="px-5 md:px-10 py-8">{children}</div>
    </main>
  );
}

export default async function PilotPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ error?: string }> }) {
  const { code: raw } = await params;
  const { error } = await searchParams;
  const code = raw.toUpperCase();
  const pilot = await pilotByCode(code);

  if (!pilot || pilot.status === "draft")
    return <Shell><div className="card p-6 max-w-xl"><h1 className="text-2xl font-extrabold">This study isn&apos;t open</h1><p className="mt-2 text-muted">Check the code with the person who invited you.</p></div></Shell>;

  const user = await getSessionUser();
  const run = user ? await runFor(pilot.id, user.id) : null;

  if (!run) {
    if (pilot.status === "closed")
      return <Shell><div className="card p-6 max-w-xl"><h1 className="text-2xl font-extrabold">This study has finished</h1><p className="mt-2 text-muted">Thanks for your interest.</p></div></Shell>;
    return (
      <Shell>
        <form action={joinPilot.bind(null, code)} className="print-card p-6 sm:p-8 max-w-2xl grid gap-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-muted"><ShieldCheck size={16} aria-hidden /> Before you start</p>
          <h1 className="font-display text-3xl font-extrabold">{pilot.title}</h1>
          <p className="text-lg">
            You&apos;re helping test a student hackathon project. No personal information is collected. You can stop at any time. If you&apos;re under 18, a parent or guardian should know you&apos;re taking part.
          </p>
          <ul className="list-disc pl-5 grid gap-1 text-muted">
            <li>About 25 minutes: a short quiz, a diagnosis, a lesson, explaining it back, and a second quiz.</li>
            <li>You&apos;ll be shown as an anonymous label (like P3). Don&apos;t type your name anywhere.</li>
            <li>Google Gemini processes explanations and study material. The before and after quizzes are scored without AI.</li>
            <li>The lessons use study notes shared by the person running this study. You get your own private copy for the session.</li>
            <li>Results are reported honestly, including if Backtrack didn&apos;t help.</li>
          </ul>
          <BackupChoice />
          {error && <p role="alert" className="font-semibold text-[#8a2443]">Couldn&apos;t start a guest session. Try again in a moment.</p>}
          <button className="btn btn-primary justify-self-start">I understand, start</button>
        </form>
      </Shell>
    );
  }

  if (run.stage === "done")
    return (
      <Shell label={run.participant_label}>
        <div className="print-card p-8 max-w-xl">
          <h1 className="font-display text-3xl font-extrabold">Thank you!</h1>
          <p className="mt-2 text-lg">You&apos;re all done. Your answers help show whether Backtrack really finds the gap behind the gap.</p>
          {run.pre && run.post && <p className="mt-3 text-muted">Quiz 1: {run.pre.correct}/{run.pre.total} · Quiz 2: {run.post.correct}/{run.post.total}</p>}
        </div>
      </Shell>
    );

  const admin = createAdminSupabase();
  const [{ data: map }, { data: mastery }] = await Promise.all([
    admin.from("maps").select("id, subject_id, title, nodes, links, created_at").eq("id", run.participant_map_id!).single(),
    admin.from("mastery").select("node_id, state").eq("map_id", run.participant_map_id!).eq("user_id", run.user_id),
  ]);
  const m = map as MapRow;
  return (
    <Shell label={run.participant_label}>
      <PilotFlow
        code={code}
        label={run.participant_label}
        stage={run.stage}
        testA={publicTest(pilot.test_a)}
        testB={publicTest(pilot.test_b)}
        mapId={m.id}
        subjectId={m.subject_id}
        graph={{ nodes: m.nodes, links: m.links }}
        mastery={Object.fromEntries((mastery ?? []).map((r) => [r.node_id, r.state as Mastery]))}
        target={run.target_node}
        focus={run.root_node ?? run.target_node}
      />
    </Shell>
  );
}
