import { aiResponse } from "@/lib/ai/once";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { starterMap } from "@/lib/ai/starter";
import { AIError, aiBudget, aiErrorResponse, callJSON } from "@/lib/ai/client";
import { mapForNotes, repairMap } from "@/lib/ai/schemas";
import { MAP_SYSTEM, mapUserText } from "@/lib/ai/prompts/map";

export const maxDuration = 300;

const Body = z.object({ subjectId: z.uuid(), starter: z.boolean().default(false) });

export async function POST(req: Request) {
  const budget = aiBudget(req.signal, true, req.headers.get("x-backtrack-backup") === "yes");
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

  return aiResponse(req, user.id, parsed.data, async (report) => {
    try {
      let reason: string | undefined;
      const generated = parsed.data.starter ? null : await callJSON({
        budget,
        report,
        userId: user.id,
        schema: mapForNotes(capped),
        repair: repairMap,
        system: MAP_SYSTEM,
        parts: [{ text: mapUserText(capped) }],
        cacheKey: `map:v1:${hash}`,
        cacheTtlH: 24 * 30,
      }).catch((e: unknown) => {
        if (!(e instanceof AIError) || ["blocked", "cancelled", "pending"].includes(e.code)) throw e;
        reason = e.code;
        return null;
      });
      if (!generated) report("local");
      const out = generated ?? starterMap(capped, subject.name);
      if (!out) return NextResponse.json({ error: "Too little readable text for a starter map. Paste notes with at least three topics.", code: reason ?? "sparse" }, { status: 422 });
      report("saving");
      // The validated graph already has safe, unique ids and a complete set of valid edges.
      const nodes = out.nodes.map((n) => ({ ...n, pages: [...new Set(n.pages)] }));
      const { data: map, error } = await supabase
        .from("maps")
        .insert({ subject_id: subject.id, title: out.title || subject.name, nodes, links: out.links })
        .select("id")
        .single();
      if (error) throw error;
      return NextResponse.json({ id: map.id, nodes: nodes.length, starter: !generated, reason });
    } catch (e) {
      const { body, status } = aiErrorResponse(e);
      return NextResponse.json(body, { status });
    }
  });
}
