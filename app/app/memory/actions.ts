"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";

/** Students can remove anything Backtrack remembers about them (RLS limits this to their own rows). */
export async function forgetMemory(id: string): Promise<void> {
  const supabase = await createServerSupabase();
  await supabase.from("memories").delete().eq("id", id);
  revalidatePath("/app/memory");
}

export async function forgetAll(): Promise<void> {
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  await supabase.from("memories").delete().eq("user_id", auth.user.id);
  revalidatePath("/app/memory");
}
