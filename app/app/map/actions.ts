"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Mastery } from "@/lib/graph/types";
import { scheduleOnGreen } from "@/lib/retention";

/** Records a mastery state for one concept. Green schedules the first retention check for tomorrow. */
export async function setMastery(mapId: string, nodeId: string, state: Mastery): Promise<void> {
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("You're signed out, so this wasn't saved.");
  const { data: prev } = await supabase.from("mastery").select("state, review_due").eq("map_id", mapId).eq("node_id", nodeId).maybeSingle();
  const review =
    state === "green" && prev?.state !== "green"
      ? scheduleOnGreen(new Date())
      : state !== "green"
        ? { review_step: 0, review_due: null }
        : {};
  const { error } = await supabase
    .from("mastery")
    .upsert({ user_id: auth.user.id, map_id: mapId, node_id: nodeId, state, updated_at: new Date().toISOString(), ...review }, { onConflict: "user_id,map_id,node_id" });
  if (error) throw new Error("Couldn't save your progress.");
  revalidatePath(`/app/map/${mapId}`);
}
