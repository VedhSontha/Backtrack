import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import type { MemoryKind } from "./types";

/** Adds a memory, or strengthens it (weight + 1) when the same one already exists for this concept. */
export async function addMemory(input: { kind: MemoryKind; mapId?: string | null; nodeId?: string | null; text: string }) {
  const supabase = await createServerSupabase();
  const text = input.text.trim().slice(0, 300);
  if (!text) return;
  let q = supabase.from("memories").select("id, weight").eq("kind", input.kind).eq("text", text);
  q = input.nodeId ? q.eq("node_id", input.nodeId) : q.is("node_id", null);
  q = input.mapId ? q.eq("map_id", input.mapId) : q.is("map_id", null);
  const { data: existing } = await q.maybeSingle();
  const { error } = existing
    ? await supabase.from("memories").update({ weight: existing.weight + 1, updated_at: new Date().toISOString() }).eq("id", existing.id)
    : await supabase.from("memories").insert({ kind: input.kind, map_id: input.mapId ?? null, node_id: input.nodeId ?? null, text });
  if (error) throw new Error("Couldn't save to your learning memory.");
}
