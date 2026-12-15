import "server-only";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { PilotMCQ, RunLite, Score, Feedback } from "@/lib/pilot";
import type { MapRow } from "@/lib/db/types";

export type PilotRow = { id: string; user_id: string; map_id: string; title: string; code: string; test_a: PilotMCQ[]; test_b: PilotMCQ[]; status: "draft" | "open" | "closed"; created_at: string };
export type Stage = "pre" | "diagnose" | "lesson" | "teach" | "post" | "feedback" | "done";
export type RunRow = RunLite & { id: string; pilot_id: string; user_id: string; participant_map_id: string | null; stage: Stage; target_node: string | null; root_node: string | null; created_at: string };

export const PILOT_COLS = "id, user_id, map_id, title, code, test_a, test_b, status, created_at";
export const RUN_COLS = "id, pilot_id, user_id, participant_label, participant_map_id, stage, target_node, root_node, root_name, pre, post, confident_misconceptions, feedback, created_at, completed_at";

export async function pilotByCode(code: string): Promise<PilotRow | null> {
  if (!/^[A-Z0-9]{6}$/.test(code)) return null;
  const { data } = await createAdminSupabase().from("pilots").select(PILOT_COLS).eq("code", code).maybeSingle();
  return (data as PilotRow | null) ?? null;
}

export async function runFor(pilotId: string, userId: string): Promise<RunRow | null> {
  const { data } = await createAdminSupabase().from("pilot_runs").select(RUN_COLS).eq("pilot_id", pilotId).eq("user_id", userId).maybeSingle();
  return (data as RunRow | null) ?? null;
}

export async function updateRun(runId: string, patch: Partial<{ stage: Stage; pre: Score; post: Score; target_node: string | null; root_node: string | null; root_name: string | null; confident_misconceptions: string[]; feedback: Feedback; completed_at: string }>) {
  const { error } = await createAdminSupabase().from("pilot_runs").update(patch).eq("id", runId);
  if (error) throw error;
}

/**
 * Copies the organiser's map (and the extracted note text it was built from, never the uploaded files)
 * into a participant's guest account, so every feature runs on their own copy.
 */
export async function copyMapForUser(mapId: string, userId: string, title: string): Promise<string> {
  const admin = createAdminSupabase();
  const { data: map, error } = await admin.from("maps").select("id, subject_id, title, nodes, links").eq("id", mapId).single();
  if (error || !map) throw error ?? new Error("Map not found");
  const m = map as MapRow;
  const { data: subject, error: sErr } = await admin.from("subjects").insert({ user_id: userId, name: `Pilot: ${title}`.slice(0, 80) }).select("id").single();
  if (sErr) throw sErr;
  const { data: mats } = await admin.from("materials").select("filename, text, pages, content_hash").eq("subject_id", m.subject_id);
  if (mats?.length) await admin.from("materials").insert(mats.map((x) => ({ ...x, user_id: userId, subject_id: subject.id, storage_path: null })));
  const { data: copy, error: mErr } = await admin.from("maps").insert({ user_id: userId, subject_id: subject.id, title: m.title, nodes: m.nodes, links: m.links }).select("id").single();
  if (mErr) throw mErr;
  return copy.id;
}

/** Tests without the answer key, for the participant's browser. */
export function publicTest(test: PilotMCQ[]) {
  return test.map(({ id, prompt, options }) => ({ id, prompt, options }));
}
