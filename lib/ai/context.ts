import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import { prerequisitesOf } from "@/lib/graph/dag";
import { pickPages } from "@/lib/pdf/pages";
import type { MapNode } from "@/lib/graph/types";
import type { MapRow } from "@/lib/db/types";

export type NodeContext = {
  map: MapRow;
  node: MapNode;
  prerequisites: string[];
  pageText: string;
  /** This student's recorded misconceptions on the concept, most frequent first. */
  memories: string[];
  memoryRows: { text: string; weight: number }[];
};

/** Everything a prompt about one concept needs. Only the signed-in user's own map (RLS). */
export async function loadNodeContext(mapId: string, nodeId: string): Promise<NodeContext | null> {
  const supabase = await createServerSupabase();
  const { data: map } = await supabase.from("maps").select("id, subject_id, title, nodes, links, created_at").eq("id", mapId).maybeSingle();
  if (!map) return null;
  const m = map as MapRow;
  const node = m.nodes.find((n) => n.id === nodeId);
  if (!node) return null;

  const [{ data: materials }, { data: mems }] = await Promise.all([
    node.pages.length ? supabase.from("materials").select("text").eq("subject_id", m.subject_id).order("created_at") : Promise.resolve({ data: [] as { text: string }[] }),
    supabase.from("memories").select("text, weight").eq("map_id", mapId).eq("node_id", nodeId).eq("kind", "misconception").order("weight", { ascending: false }).limit(5),
  ]);
  const notes = (materials ?? []).map((x) => x.text).join("\n\n");
  const graph = { nodes: m.nodes, links: m.links };
  return {
    map: m,
    node,
    prerequisites: prerequisitesOf(graph, nodeId).map((id) => m.nodes.find((n) => n.id === id)?.name ?? id),
    pageText: node.pages.length ? pickPages(notes, node.pages, 9000) : "",
    memories: (mems ?? []).map((x) => x.text),
    memoryRows: mems ?? [],
  };
}
