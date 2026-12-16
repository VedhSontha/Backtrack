"use server";

import { requireUser } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { practiceFor } from "@/lib/ai/practice";
import { z } from "zod";

export async function loadPractice(mapId: string, nodeId: string) {
  const user = await requireUser("/app");
  if (!z.uuid().safeParse(mapId).success || !z.string().max(60).safeParse(nodeId).success) return null;
  const db = await createServerSupabase();
  const { data } = await db.from("maps").select("nodes,links").eq("id", mapId).eq("user_id", user.id).maybeSingle();
  return data ? practiceFor(data, nodeId) : null;
}
