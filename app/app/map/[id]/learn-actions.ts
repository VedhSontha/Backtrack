"use server";

import { revalidatePath } from "next/cache";
import { setMastery } from "@/app/app/map/actions";
import { addMemory } from "@/lib/db/memories";
import type { Mastery } from "@/lib/graph/types";
import { memoryText } from "@/lib/rootcause/mcq";
import type { NodeResult } from "@/lib/rootcause/engine";

const TO_MASTERY: Record<NodeResult, Mastery> = { understood: "green", shaky: "amber", gap: "gap" };

/** Records what a diagnosis (or check) found about one concept: mastery colour + misconceptions seen. */
export async function saveNodeResult(input: {
  mapId: string;
  nodeId: string;
  result: NodeResult;
  misconceptions: { tag: string; text: string }[];
}): Promise<void> {
  await setMastery(input.mapId, input.nodeId, TO_MASTERY[input.result]);
  for (const m of input.misconceptions) {
    if (m.tag && m.text) await addMemory({ kind: "misconception", mapId: input.mapId, nodeId: input.nodeId, text: memoryText(m.tag, m.text) });
  }
  if (input.result === "understood") await addMemory({ kind: "strength", mapId: input.mapId, nodeId: input.nodeId, text: "Understood in a diagnosis" });
}

/** A one-line record of a finished session, for the memory page and the AI's context. */
export async function saveSession(input: { mapId: string; text: string }) {
  await addMemory({ kind: "session", mapId: input.mapId, text: `${new Date().toISOString().slice(0, 10)}: ${input.text}` });
  revalidatePath("/app/memory");
}

/**
 * Records the outcome of any learning activity. `mastery` is applied only when the concept's current
 * state is in `ifCurrentIn` (when given), so e.g. finishing a lesson never downgrades a green concept.
 */
export async function recordOutcome(input: {
  mapId: string;
  nodeId: string;
  mastery?: Mastery | null;
  ifCurrentIn?: Mastery[];
  misconceptions?: { tag: string; text: string }[];
  session?: string;
}): Promise<void> {
  const { createServerSupabase } = await import("@/lib/supabase/server");
  if (input.mastery) {
    let apply = true;
    if (input.ifCurrentIn) {
      const supabase = await createServerSupabase();
      const { data } = await supabase.from("mastery").select("state").eq("map_id", input.mapId).eq("node_id", input.nodeId).maybeSingle();
      apply = input.ifCurrentIn.includes((data?.state as Mastery | undefined) ?? "untested");
    }
    if (apply) await setMastery(input.mapId, input.nodeId, input.mastery);
  }
  for (const m of input.misconceptions ?? []) {
    if (m.tag && m.text) await addMemory({ kind: "misconception", mapId: input.mapId, nodeId: input.nodeId, text: memoryText(m.tag, m.text) });
  }
  if (input.session) await addMemory({ kind: "session", mapId: input.mapId, text: `${new Date().toISOString().slice(0, 10)}: ${input.session}` });
  revalidatePath(`/app/map/${input.mapId}`);
}
