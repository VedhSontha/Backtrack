import { aiResponse } from "@/lib/ai/once";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { aiBudget, aiErrorResponse, callJSON } from "@/lib/ai/client";
import { loadNodeContext } from "@/lib/ai/context";
import { TeachReplySchema, reportForNotes } from "@/lib/ai/schemas";
import { TEACH_REPLY_SYSTEM, TEACH_REPORT_SYSTEM, teachUserText } from "@/lib/ai/prompts/teachback";
import { trimTurns } from "@/lib/teachback";

export const maxDuration = 300;
const Body = z.object({
  mapId: z.uuid(),
  nodeId: z.string().max(60),
  turns: z.array(z.object({ role: z.enum(["student", "classmate"]), text: z.string().max(4000) })).max(20),
  finish: z.boolean().optional(),
});

export async function POST(req: Request) {
  const budget = aiBudget(req.signal, false, req.headers.get("x-backtrack-backup") === "yes");
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  const turns = trimTurns(parsed.data.turns);
  if (!turns.some((t) => t.role === "student")) return NextResponse.json({ error: "Explain it first." }, { status: 400 });
  const ctx = await loadNodeContext(parsed.data.mapId, parsed.data.nodeId);
  if (!ctx) return NextResponse.json({ error: "Concept not found." }, { status: 404 });

  return aiResponse(req, user.id, parsed.data, async (notify) => {
    try {
      if (parsed.data.finish) {
        const report = await callJSON({ budget, report: notify, userId: user.id, schema: reportForNotes(ctx.pageText), system: TEACH_REPORT_SYSTEM, parts: [{ text: teachUserText(ctx, turns) }] });
        return NextResponse.json({ report });
      }
      const out = await callJSON({ budget, report: notify, userId: user.id, schema: TeachReplySchema, system: TEACH_REPLY_SYSTEM, parts: [{ text: teachUserText(ctx, turns) }] });
      return NextResponse.json({ reply: out.reply });
    } catch (e) {
      const { body, status } = aiErrorResponse(e);
      return NextResponse.json(body, { status });
    }
  });
}
