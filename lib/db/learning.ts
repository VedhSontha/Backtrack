import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import { loadMap } from "./maps";

/** A map with mastery, plus concepts proven understood in the last 7 days (skipped by diagnoses). */
export async function loadLearning(mapId: string) {
  const loaded = await loadMap(mapId);
  if (!loaded) return null;
  const supabase = await createServerSupabase();
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const { data } = await supabase.from("mastery").select("node_id").eq("map_id", mapId).eq("state", "green").gte("updated_at", since);
  return { ...loaded, recentGreen: (data ?? []).map((r) => r.node_id as string) };
}
