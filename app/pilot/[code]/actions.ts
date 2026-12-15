"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/auth";
import { copyMapForUser, pilotByCode, runFor, updateRun, type Stage } from "@/lib/db/pilot";
import { nextLabel, scoreTest, weakestNode, type Feedback } from "@/lib/pilot";
import { depths } from "@/lib/graph/dag";
import type { MapRow } from "@/lib/db/types";

/** Consent given: sign in as an anonymous guest (no name or email), get the next P-label and a copy of the map. */
export async function joinPilot(code: string): Promise<void> {
  const pilot = await pilotByCode(code);
  if (!pilot || pilot.status !== "open") redirect(`/pilot/${code}`);
  let user = await getSessionUser();
  if (!user) {
    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.signInAnonymously();
    if (error) redirect(`/pilot/${code}?error=signin`);
    user = await getSessionUser();
  }
  if (!user) redirect(`/pilot/${code}?error=signin`);
  if (await runFor(pilot.id, user.id)) redirect(`/pilot/${code}`);

  const admin = createAdminSupabase();
  const mapCopy = await copyMapForUser(pilot.map_id, user.id, pilot.title);
  for (let i = 0; i < 5; i++) {
    const { data: rows } = await admin.from("pilot_runs").select("participant_label").eq("pilot_id", pilot.id);
    const label = nextLabel((rows ?? []).map((r) => r.participant_label));
    const { error } = await admin.from("pilot_runs").insert({ pilot_id: pilot.id, user_id: user.id, participant_label: label, participant_map_id: mapCopy, stage: "pre" });
    if (!error) break;
    if (error.code !== "23505") throw error;
    if (await runFor(pilot.id, user.id)) break;
  }
  redirect(`/pilot/${code}`);
}

async function current(code: string, expected: Stage) {
  const pilot = await pilotByCode(code);
  const user = await getSessionUser();
  if (!pilot || !user) throw new Error("Not in this pilot.");
  const run = await runFor(pilot.id, user.id);
  if (!run || run.stage !== expected) throw new Error("This step is already done.");
  return { pilot, run };
}

/** Scores a test on the server (the browser never gets the answer key). Only the score and picks are stored. */
export async function submitTest(code: string, which: "pre" | "post", picks: Record<string, number>): Promise<void> {
  const { pilot, run } = await current(code, which);
  const test = which === "pre" ? pilot.test_a : pilot.test_b;
  const score = scoreTest(test, picks);
  if (which === "pre") {
    const { data: map } = await createAdminSupabase().from("maps").select("nodes, links").eq("id", pilot.map_id).single();
    const m = map as Pick<MapRow, "nodes" | "links">;
    await updateRun(run.id, { pre: score, target_node: weakestNode(test, picks, depths(m)), stage: "diagnose" });
  } else {
    await updateRun(run.id, { post: score, stage: "feedback" });
  }
  revalidatePath(`/pilot/${code}`);
}

export async function finishDiagnosis(code: string, r: { target: string; root: string | null; rootName: string | null; confident: string[] }): Promise<void> {
  const { run } = await current(code, "diagnose");
  await updateRun(run.id, { target_node: r.target, root_node: r.root, root_name: r.rootName, confident_misconceptions: r.confident.slice(0, 10), stage: "lesson" });
  revalidatePath(`/pilot/${code}`);
}

export async function finishStep(code: string, from: "lesson" | "teach"): Promise<void> {
  const { run } = await current(code, from);
  await updateRun(run.id, { stage: from === "lesson" ? "teach" : "post" });
  revalidatePath(`/pilot/${code}`);
}

export async function submitFeedback(code: string, f: Feedback): Promise<void> {
  const { run } = await current(code, "feedback");
  const diagnosis = (["yes", "partly", "no"] as const).includes(f.diagnosis) ? f.diagnosis : "partly";
  await updateRun(run.id, { feedback: { diagnosis, comment: (f.comment ?? "").slice(0, 1000) }, stage: "done", completed_at: new Date().toISOString() });
  revalidatePath(`/pilot/${code}`);
}
