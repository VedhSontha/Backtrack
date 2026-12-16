import { aiResponse } from "@/lib/ai/once";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { aiBudget, aiErrorResponse, AIError, callJSON } from "@/lib/ai/client";
import { loadNodeContext } from "@/lib/ai/context";
import { DiagnosticSchema } from "@/lib/ai/schemas";
import { DIAGNOSTIC_SYSTEM, diagnosticUserText } from "@/lib/ai/prompts/diagnostic";
import { tidyMCQ } from "@/lib/rootcause/mcq";

export const maxDuration = 300;
const Body = z.object({ mapId: z.uuid(), nodeId: z.string().max(60), step: z.number().int().min(0).max(10) });

/** One fresh quick-check question for a retention review. Cached per step, so each review gets a new question. */
export async function POST(req: Request) {
  const budget = aiBudget(req.signal, false, req.headers.get("x-backtrack-backup") === "yes");
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  const { mapId, nodeId, step } = parsed.data;
  const ctx = await loadNodeContext(mapId, nodeId);
  if (!ctx) return NextResponse.json({ error: "Concept not found." }, { status: 404 });
  return aiResponse(req, user.id, parsed.data, async (report) => {
    try {
      const out = await callJSON({
        budget,
        report,
        userId: user.id,
        schema: DiagnosticSchema,
        system: DIAGNOSTIC_SYSTEM,
        parts: [{ text: `${diagnosticUserText(ctx)}\n\nThis is a spaced-repetition check days after the student learned it: test recall and understanding, not a trick.` }],
        cacheKey: `review:v1:${user.id}:${mapId}:${nodeId}:${step}`,
        cacheTtlH: 24,
      });
      // Alternate which generated question is used so consecutive steps differ even if the cache is cold.
      const q = tidyMCQ(step % 2 ? out.followUp : out.main, `${user.id}:${nodeId}:r${step}`);
      if (!q) throw new AIError("invalid");
      return NextResponse.json({ question: q });
    } catch (e) {
      const { body, status } = aiErrorResponse(e);
      return NextResponse.json(body, { status });
    }
  });
}
