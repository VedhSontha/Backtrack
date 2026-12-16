"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { operationKey, once } from "@/lib/ai/once";
import { aiBudget, AIError, callJSON } from "@/lib/ai/client";
import { pilotForConcepts } from "@/lib/ai/schemas";
import { PILOT_TESTS_SYSTEM, pilotUserText } from "@/lib/ai/prompts/pilot";
import { depths } from "@/lib/graph/dag";
import { pilotCode, shuffleQuiz, type PilotMCQ } from "@/lib/pilot";
import type { MapRow } from "@/lib/db/types";

export async function createPilot(form: FormData): Promise<void> {
  const user = await requireUser("/app/pilot");
  const mapId = String(form.get("mapId") ?? "");
  const title = String(form.get("title") ?? "").trim().slice(0, 80) || "Backtrack pilot";
  // Participants get a copy of this subject's extracted notes: the organiser must confirm they may share them.
  if (form.get("shareOk") !== "on") throw new Error("Confirm you're allowed to share these notes first.");
  const supabase = await createServerSupabase();
  // Only your own maps (row-level security): participants get an admin-made copy of this map.
  const { data: own } = await supabase.from("maps").select("id").eq("id", mapId).eq("user_id", user.id).maybeSingle();
  if (!own) throw new Error("Choose one of your own maps.");
  let id: string | null = null;
  for (let i = 0; i < 4 && !id; i++) {
    const { data, error } = await supabase.from("pilots").insert({ user_id: user.id, map_id: mapId, title, code: pilotCode() }).select("id").single();
    if (data) id = data.id;
    else if (error && error.code !== "23505") throw error;
  }
  if (!id) throw new Error("Couldn't create a pilot code. Try again.");
  redirect(`/app/pilot/${id}`);
}

/** Drafts two matched 6-question tests from the map. The organiser reviews and edits them before opening. */
export async function draftTests(pilotId: string, backup = false): Promise<{ error: string; code?: string } | { a: PilotMCQ[]; b: PilotMCQ[] }> {
  const budget = aiBudget(undefined, true, backup === true);
  const user = await requireUser("/app/pilot");
  const supabase = await createServerSupabase();
  const { data: pilot } = await supabase.from("pilots").select("id, map_id, title, status").eq("id", pilotId).maybeSingle();
  if (!pilot) return { error: "Pilot not found." };
  if (pilot.status !== "draft") return { error: "Tests can only change before the pilot opens." };
  const { data: map } = await supabase.from("maps").select("id, subject_id, title, nodes, links").eq("id", pilot.map_id).single();
  const m = map as MapRow;
  const d = depths({ nodes: m.nodes, links: m.links });
  const { data: mats } = await supabase.from("materials").select("text").eq("subject_id", m.subject_id).order("created_at");
  const notes = (mats ?? []).map((x) => x.text).join("\n\n").slice(0, 20000);
  try {
    return await once(operationKey(user.id, "pilot", [pilot.id, backup === true]), async () => {
      const out = await callJSON({
        budget,
        userId: user.id,
        schema: pilotForConcepts(new Set(m.nodes.map((n) => n.id))),
        system: PILOT_TESTS_SYSTEM,
        parts: [{ text: pilotUserText(pilot.title, m.nodes.map((n) => ({ ...n, depth: d[n.id] ?? 0 })), notes) }],
      });
      const pairs = out.pairs;
      // Spread the right answers over A–D: a draft often puts them first, and participants would spot it.
      const test_a: PilotMCQ[] = shuffleQuiz(pairs.map((p, i) => ({ id: `a${i + 1}`, nodeId: p.nodeId, ...p.a })), `${pilotId}:a`);
      const test_b: PilotMCQ[] = shuffleQuiz(pairs.map((p, i) => ({ id: `b${i + 1}`, nodeId: p.nodeId, ...p.b })), `${pilotId}:b`);
      const { data: saved, error } = await supabase.from("pilots").update({ test_a, test_b }).eq("id", pilotId).eq("status", "draft").select("id").maybeSingle();
      if (error || !saved) return { error: "Couldn't save. Check that the pilot is still a draft." };
      revalidatePath(`/app/pilot/${pilotId}`);
      return { a: test_a, b: test_b };
    });
  } catch (e) {
    return { error: e instanceof AIError ? e.userMessage : "Couldn't draft the tests. Try again.", code: e instanceof AIError ? e.code : "save" };
  }
}

const Item = z.object({ id: z.string().max(10), nodeId: z.string().max(60), prompt: z.string().min(1).max(400), options: z.array(z.string().min(1).max(160)).min(2).max(4), answer: z.number().int().min(0).max(3) })
  .refine((q) => q.answer < q.options.length, "answer out of range");
const Tests = z.object({ a: z.array(Item).min(1).max(12), b: z.array(Item).min(1).max(12) });

export async function saveTests(pilotId: string, a: PilotMCQ[], b: PilotMCQ[]): Promise<{ error?: string }> {
  await requireUser("/app/pilot");
  const parsed = Tests.safeParse({ a, b });
  if (!parsed.success) return { error: "Every question needs a prompt, at least 2 options and a correct answer." };
  if (parsed.data.a.length !== parsed.data.b.length) return { error: "Tests A and B need the same number of questions." };
  const supabase = await createServerSupabase();
  const { data: saved, error } = await supabase.from("pilots").update({ test_a: parsed.data.a, test_b: parsed.data.b }).eq("id", pilotId).eq("status", "draft").select("id").maybeSingle();
  if (error || !saved) return { error: "Couldn't save. Check that the pilot is still a draft." };
  revalidatePath(`/app/pilot/${pilotId}`);
  return {};
}

export async function setPilotStatus(pilotId: string, status: "open" | "closed"): Promise<{ error?: string }> {
  await requireUser("/app/pilot");
  const supabase = await createServerSupabase();
  const { data: p } = await supabase.from("pilots").select("test_a, test_b").eq("id", pilotId).maybeSingle();
  if (!p) return { error: "Pilot not found." };
  if (status === "open" && (!(p.test_a as unknown[]).length || !(p.test_b as unknown[]).length)) return { error: "Add both tests before opening." };
  await supabase.from("pilots").update({ status }).eq("id", pilotId);
  revalidatePath(`/app/pilot/${pilotId}`);
  return {};
}
