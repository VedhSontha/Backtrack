"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import { afterReview } from "@/lib/retention";
import { addMemory } from "@/lib/db/memories";
import { memoryText } from "@/lib/rootcause/mcq";

/** Applies a quick-check result: a pass climbs the 1/3/7/14 day ladder, a miss drops to amber and restarts it. */
export async function submitReview(input: { mapId: string; nodeId: string; ok: boolean; misconception?: { tag: string; text: string } }) {
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("You're signed out, so this wasn't saved.");
  const { data: prev } = await supabase.from("mastery").select("review_step").eq("map_id", input.mapId).eq("node_id", input.nodeId).maybeSingle();
  const next = afterReview({ review_step: prev?.review_step ?? 0 }, input.ok, new Date());
  const { error } = await supabase
    .from("mastery")
    .upsert({ user_id: auth.user.id, map_id: input.mapId, node_id: input.nodeId, updated_at: new Date().toISOString(), ...next }, { onConflict: "user_id,map_id,node_id" });
  if (error) throw new Error("Couldn't save your review.");
  if (!input.ok && input.misconception?.tag)
    await addMemory({ kind: "misconception", mapId: input.mapId, nodeId: input.nodeId, text: memoryText(input.misconception.tag, input.misconception.text) });
  revalidatePath("/app");
  revalidatePath(`/app/map/${input.mapId}`);
}

/** Demo helper (labelled in Settings): makes up to 3 of your understood concepts due now, so the review flow can be shown. */
export async function loadDemoReviews(): Promise<{ count: number }> {
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { count: 0 };
  const { data } = await supabase.from("mastery").select("id").eq("state", "green").limit(3);
  const ids = (data ?? []).map((r) => r.id);
  if (ids.length) await supabase.from("mastery").update({ review_due: new Date(Date.now() - 60_000).toISOString() }).in("id", ids);
  revalidatePath("/app");
  return { count: ids.length };
}
