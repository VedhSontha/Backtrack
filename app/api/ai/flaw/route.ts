import { aiResponse } from "@/lib/ai/once";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { aiBudget, aiErrorResponse, AIError, callJSON } from "@/lib/ai/client";
import { loadNodeContext } from "@/lib/ai/context";
import { FlawSchema } from "@/lib/ai/schemas";
import { FLAW_SYSTEM, flawUserText } from "@/lib/ai/prompts/flaw";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { flawPassed, scorePicks } from "@/lib/flaw";

export const maxDuration = 300;
const Body = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("create"), mapId: z.uuid(), nodeId: z.string().max(60) }),
  z.object({ mode: z.literal("grade"), roundId: z.uuid(), picked: z.array(z.string().max(10)).max(10) }),
]);

type Fix = { id: string; text: string; misconceptionTag: string; misconception: string; fix: string };

/**
 * create: writes a worked solution with planted mistakes. The answers are stored server-side
 * (flaw_rounds is service-role only) and never sent to the browser until grading.
 */
export async function POST(req: Request) {
  const budget = aiBudget(req.signal, false, req.headers.get("x-backtrack-backup") === "yes");
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  const admin = createAdminSupabase();

  return aiResponse(req, user.id, parsed.data, async (report) => {
    try {
      if (parsed.data.mode === "create") {
        const ctx = await loadNodeContext(parsed.data.mapId, parsed.data.nodeId);
        if (!ctx) return NextResponse.json({ error: "Concept not found." }, { status: 404 });
        const out = await callJSON({ budget, report, userId: user.id, schema: FlawSchema, system: FLAW_SYSTEM, parts: [{ text: flawUserText(ctx) }] });
        const steps = out.steps.map((s, i) => ({ ...s, id: `s${i + 1}` }));
        const flawed = steps.filter((s) => s.flawed);
        if (flawed.length < 1 || flawed.length > 2) throw new AIError("invalid");
        const fixes: Fix[] = flawed.map((s) => ({ id: s.id, text: s.text, misconceptionTag: s.misconceptionTag, misconception: s.misconception, fix: s.fix }));
        const { data, error } = await admin
          .from("flaw_rounds")
          .insert({ user_id: user.id, map_id: ctx.map.id, node_id: ctx.node.id, problem: out.problem, steps: steps.map(({ id, text }) => ({ id, text })), flaw_ids: flawed.map((s) => s.id), fixes })
          .select("id")
          .single();
        if (error) throw error;
        return NextResponse.json({ roundId: data.id, problem: out.problem, steps: steps.map(({ id, text }) => ({ id, text })), flawCount: flawed.length });
      }

      const { data: round } = await admin.from("flaw_rounds").select("user_id, map_id, node_id, flaw_ids, fixes").eq("id", parsed.data.roundId).maybeSingle();
      if (!round || round.user_id !== user.id) return NextResponse.json({ error: "Round not found." }, { status: 404 });
      const score = scorePicks(parsed.data.picked, round.flaw_ids);
      return NextResponse.json({ ...score, passed: flawPassed(score), fixes: round.fixes as Fix[], mapId: round.map_id, nodeId: round.node_id });
    } catch (e) {
      const { body, status } = aiErrorResponse(e);
      return NextResponse.json(body, { status });
    }
  });
}
