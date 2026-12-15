"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import { chunkPages } from "@/lib/pdf/chunk";

export type SaveMaterialResult = { error?: string; id?: string; truncated?: boolean };

/** Saves extracted text for a subject. `pages` is one string per PDF page (or a single pasted block). */
export async function saveMaterial(input: { subjectId: string; filename: string; pages: string[]; storagePath?: string | null }): Promise<SaveMaterialResult> {
  const chunked = chunkPages(input.pages.map((p) => String(p ?? "")));
  if (chunked.empty) return { error: "This file has no readable text. If it's a scan or photo, paste the text instead." };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("materials")
    .insert({
      subject_id: input.subjectId,
      filename: input.filename.slice(0, 120) || "Notes",
      storage_path: input.storagePath ?? null,
      text: chunked.text,
      pages: chunked.pagesUsed,
      content_hash: createHash("sha256").update(chunked.text).digest("hex"),
    })
    .select("id")
    .single();
  if (error) return { error: "Couldn't save the notes. Try again." };
  revalidatePath(`/app/subjects/${input.subjectId}`);
  return { id: data.id, truncated: chunked.truncated };
}

export async function deleteMaterial(id: string, subjectId: string) {
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("materials").select("storage_path").eq("id", id).maybeSingle();
  if (data?.storage_path) await supabase.storage.from("materials").remove([data.storage_path]);
  await supabase.from("materials").delete().eq("id", id);
  revalidatePath(`/app/subjects/${subjectId}`);
}
