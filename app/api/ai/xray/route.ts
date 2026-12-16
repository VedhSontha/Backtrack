import { aiResponse } from "@/lib/ai/once";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { aiBudget, aiErrorResponse, callJSON } from "@/lib/ai/client";
import { xrayForConcepts } from "@/lib/ai/schemas";
import { XRAY_SYSTEM, xrayUserText } from "@/lib/ai/prompts/xray";
import { createServerSupabase } from "@/lib/supabase/server";
import type { MapNode } from "@/lib/graph/types";

export const maxDuration = 300;
const Body = z.object({
  mapId: z.uuid().nullable(),
  image: z.object({ base64: z.string().max(12_000_000), mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]) }),
});

export async function POST(req: Request) {
  const budget = aiBudget(req.signal, false, req.headers.get("x-backtrack-backup") === "yes");
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That photo couldn't be read. Try a JPG or PNG." }, { status: 400 });

  let concepts: { id: string; name: string }[] = [];
  if (parsed.data.mapId) {
    const supabase = await createServerSupabase();
    const { data } = await supabase.from("maps").select("nodes").eq("id", parsed.data.mapId).maybeSingle();
    concepts = ((data?.nodes ?? []) as MapNode[]).map((n) => ({ id: n.id, name: n.name }));
  }

  return aiResponse(req, user.id, parsed.data, async (report) => {
    try {
      const out = await callJSON({
        budget,
        report,
        userId: user.id,
        schema: xrayForConcepts(new Set(concepts.map((c) => c.id))),
        system: XRAY_SYSTEM,
        parts: [{ image: parsed.data.image }, { text: xrayUserText(concepts) }],
      });
      return NextResponse.json({ ...out, nodeName: concepts.find((c) => c.id === out.nodeId)?.name ?? null });
    } catch (e) {
      const { body, status } = aiErrorResponse(e);
      return NextResponse.json(body, { status });
    }
  });
}
