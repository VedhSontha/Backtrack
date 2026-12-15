"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { SUBJECT_COLORS, SUBJECT_ICONS, type ActionResult } from "@/lib/db/types";
import type { TopicStatus } from "@/lib/progress";

function clean(s: unknown, max: number) {
  return String(s ?? "").trim().slice(0, max);
}

export async function createSubject(_: ActionResult, form: FormData): Promise<ActionResult> {
  const name = clean(form.get("name"), 80);
  if (!name) return { error: "Give the subject a name." };
  const color = (SUBJECT_COLORS as readonly string[]).includes(String(form.get("color"))) ? String(form.get("color")) : SUBJECT_COLORS[0];
  const icon = (SUBJECT_ICONS as readonly string[]).includes(String(form.get("icon"))) ? String(form.get("icon")) : "book";
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("subjects").insert({ name, color, icon }).select("id").single();
  if (error) return { error: "Couldn't save the subject. Try again." };
  revalidatePath("/app", "layout");
  redirect(`/app/subjects/${data.id}`);
}

export async function renameSubject(id: string, name: string): Promise<ActionResult> {
  const n = clean(name, 80);
  if (!n) return { error: "A subject needs a name." };
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("subjects").update({ name: n }).eq("id", id);
  if (error) return { error: "Couldn't rename the subject." };
  revalidatePath("/app", "layout");
  return {};
}

export async function deleteSubject(id: string): Promise<void> {
  const supabase = await createServerSupabase();
  await supabase.from("subjects").delete().eq("id", id);
  revalidatePath("/app", "layout");
  redirect("/app/subjects");
}

export async function addTopics(subjectId: string, titles: string[], nodeIds?: (string | null)[]): Promise<ActionResult> {
  const supabase = await createServerSupabase();
  const { count } = await supabase.from("topics").select("id", { count: "exact", head: true }).eq("subject_id", subjectId);
  const start = count ?? 0;
  const rows = titles
    .map((t, i) => ({ title: clean(t, 160), node_id: nodeIds?.[i] ?? null, i }))
    .filter((r) => r.title)
    .map((r, k) => ({ subject_id: subjectId, title: r.title, node_id: r.node_id, position: start + k }));
  if (!rows.length) return { error: "Type a topic first." };
  const { error } = await supabase.from("topics").insert(rows);
  if (error) return { error: "Couldn't add the topic." };
  revalidatePath(`/app/subjects/${subjectId}`);
  revalidatePath("/app");
  return {};
}

export async function setTopicStatus(id: string, subjectId: string, status: TopicStatus): Promise<ActionResult> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("topics").update({ status }).eq("id", id);
  if (error) return { error: "Couldn't update the topic." };
  revalidatePath(`/app/subjects/${subjectId}`);
  revalidatePath("/app");
  return {};
}

export async function updateTopic(id: string, subjectId: string, patch: { title?: string; notes?: string }): Promise<ActionResult> {
  const supabase = await createServerSupabase();
  const upd: Record<string, string> = {};
  if (patch.title !== undefined) upd.title = clean(patch.title, 160);
  if (patch.notes !== undefined) upd.notes = String(patch.notes).slice(0, 4000);
  if (upd.title === "") return { error: "A topic needs a title." };
  const { error } = await supabase.from("topics").update(upd).eq("id", id);
  if (error) return { error: "Couldn't save the topic." };
  revalidatePath(`/app/subjects/${subjectId}`);
  return {};
}

export async function deleteTopic(id: string, subjectId: string): Promise<ActionResult> {
  const supabase = await createServerSupabase();
  await supabase.from("topics").delete().eq("id", id);
  revalidatePath(`/app/subjects/${subjectId}`);
  revalidatePath("/app");
  return {};
}

export async function reorderTopics(subjectId: string, ids: string[]): Promise<ActionResult> {
  const supabase = await createServerSupabase();
  await Promise.all(ids.map((id, position) => supabase.from("topics").update({ position }).eq("id", id)));
  revalidatePath(`/app/subjects/${subjectId}`);
  return {};
}
