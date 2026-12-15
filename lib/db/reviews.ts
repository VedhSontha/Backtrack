import { createServerSupabase } from "@/lib/supabase/server";
import type { MapNode } from "@/lib/graph/types";

export type DueReview = { mapId: string; nodeId: string; name: string; mapTitle: string; step: number };

/** Retention checks that are due now, oldest first, with concept names. */
export async function loadDueReviews(limit = 10): Promise<DueReview[]> {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("mastery")
    .select("map_id, node_id, review_step, review_due, maps(title, nodes)")
    .lte("review_due", new Date().toISOString())
    .order("review_due")
    .limit(limit);
  return (data ?? []).flatMap((r) => {
    const map = r.maps as unknown as { title: string; nodes: MapNode[] } | null;
    const node = map?.nodes.find((n) => n.id === r.node_id);
    return node ? [{ mapId: r.map_id, nodeId: r.node_id, name: node.name, mapTitle: map!.title, step: r.review_step ?? 0 }] : [];
  });
}
