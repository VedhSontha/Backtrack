import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Mastery } from "@/lib/graph/types";
import type { MapRow } from "./types";

/** A map (only the signed-in user's own, via RLS) with its mastery states. */
export async function loadMap(id: string): Promise<{ map: MapRow; mastery: Record<string, Mastery> } | null> {
  const supabase = await createServerSupabase();
  const { data: map } = await supabase.from("maps").select("id, subject_id, title, nodes, links, created_at").eq("id", id).maybeSingle();
  if (!map) return null;
  const { data: rows } = await supabase.from("mastery").select("node_id, state").eq("map_id", id);
  const mastery: Record<string, Mastery> = Object.fromEntries((rows ?? []).map((r) => [r.node_id, r.state as Mastery]));
  return { map: map as MapRow, mastery };
}
