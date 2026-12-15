import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { aiErrorResponse, callJSON } from "@/lib/ai/client";
import { MapSchema } from "@/lib/ai/schemas";
import { MAP_SYSTEM, mapUserText } from "@/lib/ai/prompts/map";
import { sanitizeGraph } from "@/lib/graph/dag";
import { slugify } from "@/lib/graph/slug";

export const maxDuration = 60;

const Body = z.object({ subjectId: z.uuid() });

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request." }, { status: 400 });

  const supabase = await createServerSupabase();
  const { data: subject } = await supabase.from("subjects").select("id, name").eq("id", parsed.data.subjectId).maybeSingle();
  if (!subject) return NextResponse.json({ error: "Subject not found." }, { status: 404 });
  const { data: materials } = await supabase.from("materials").select("filename, text").eq("subject_id", subject.id).order("created_at");
  if (!materials?.length) return NextResponse.json({ error: "Add some notes first." }, { status: 400 });

  // One file keeps its page numbers as-is; several files are labelled so the AI can tell them apart.
  const notes = materials.length === 1 ? materials[0].text : materials.map((m) => `=== ${m.filename} ===\n${m.text}`).join("\n\n");
  const capped = notes.slice(0, 150_000);
  const hash = createHash("sha256").update(capped).digest("hex");

  try {
    const out = await callJSON({
      userId: user.id,
      schema: MapSchema,
      system: MAP_SYSTEM,
      parts: [{ text: mapUserText(capped) }],
      cacheKey: `map:v1:${hash}`,
      cacheTtlH: 24 * 30,
    });

    // Normalise ids to slugs, keeping links pointing at the same concepts.
    const idMap = new Map<string, string>();
    const used = new Set<string>();
    const nodes = out.nodes.map((n) => {
      let id = slugify(n.id || n.name);
      for (let i = 2; used.has(id); i++) id = `${slugify(n.id || n.name, 36)}-${i}`;
      used.add(id);
      idMap.set(n.id, id);
      return { ...n, id, pages: [...new Set(n.pages)].filter((p) => p > 0).slice(0, 6) };
    });
    const links = out.links.map((l) => ({ source: idMap.get(l.source) ?? l.source, target: idMap.get(l.target) ?? l.target, strength: l.strength }));
    const graph = sanitizeGraph({ nodes, links });
    if (graph.nodes.length < 3) return NextResponse.json({ error: "Couldn't find enough concepts in these notes. Try adding more pages." }, { status: 422 });

    const { data: map, error } = await supabase
      .from("maps")
      .insert({ subject_id: subject.id, title: out.title || subject.name, nodes: graph.nodes, links: graph.links })
      .select("id")
      .single();
    if (error) throw error;
    return NextResponse.json({ id: map.id, nodes: graph.nodes.length });
  } catch (e) {
    const { body, status } = aiErrorResponse(e);
    return NextResponse.json(body, { status });
  }
}
