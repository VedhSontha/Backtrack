"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/db/types";
import type { EventKind } from "@/lib/planner";

const KINDS: EventKind[] = ["exam", "quiz", "deadline"];

function refresh(subjectId?: string | null) {
  revalidatePath("/app");
  revalidatePath("/app/planner");
  if (subjectId) revalidatePath(`/app/subjects/${subjectId}`);
}

export async function createEvent(input: { title: string; kind: EventKind; startsAt: string; subjectId: string | null }): Promise<ActionResult> {
  const title = input.title.trim().slice(0, 120);
  if (!title) return { error: "Give it a name, e.g. Calculus mid-term." };
  if (!KINDS.includes(input.kind)) return { error: "Pick exam, quiz or deadline." };
  const when = new Date(input.startsAt);
  if (Number.isNaN(when.getTime())) return { error: "Pick a date." };
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("events").insert({ title, kind: input.kind, starts_at: when.toISOString(), subject_id: input.subjectId });
  if (error) return { error: "Couldn't save it. Try again." };
  refresh(input.subjectId);
  return {};
}

export async function deleteEvent(id: string, subjectId: string | null): Promise<ActionResult> {
  const supabase = await createServerSupabase();
  await supabase.from("events").delete().eq("id", id);
  refresh(subjectId);
  return {};
}

export async function createTodo(input: { title: string; dueDate: string | null; subjectId: string | null; topicId?: string | null }): Promise<ActionResult> {
  const title = input.title.trim().slice(0, 200);
  if (!title) return { error: "Type what you need to do." };
  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("todos")
    .insert({ title, due_date: input.dueDate || null, subject_id: input.subjectId, topic_id: input.topicId ?? null });
  if (error) return { error: "Couldn't save the to-do." };
  refresh(input.subjectId);
  return {};
}

export async function createTodos(items: { title: string; dueDate: string | null; subjectId: string | null }[]): Promise<ActionResult> {
  const rows = items.map((i) => ({ title: i.title.trim().slice(0, 200), due_date: i.dueDate, subject_id: i.subjectId })).filter((r) => r.title);
  if (!rows.length) return {};
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("todos").insert(rows);
  if (error) return { error: "Couldn't add those to your planner." };
  refresh(rows[0].subject_id);
  return {};
}

export async function toggleTodo(id: string, done: boolean): Promise<ActionResult> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("todos").update({ done }).eq("id", id);
  if (error) return { error: "Couldn't update the to-do." };
  refresh();
  return {};
}

export async function deleteTodo(id: string): Promise<ActionResult> {
  const supabase = await createServerSupabase();
  await supabase.from("todos").delete().eq("id", id);
  refresh();
  return {};
}
