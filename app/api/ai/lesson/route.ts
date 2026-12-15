import { NextResponse } from "next/server";
import { validCites } from "@/lib/pdf/pages";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { aiErrorResponse, callJSON } from "@/lib/ai/client";
import { loadNodeContext } from "@/lib/ai/context";
import { LessonSchema } from "@/lib/ai/schemas";
import { LESSON_SYSTEM, lessonUserText } from "@/lib/ai/prompts/lesson";
import { tidyMCQ } from "@/lib/rootcause/mcq";

export const maxDuration = 60;
const Body = z.object({ mapId: z.uuid(), nodeId: z.string().max(60) });

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  const ctx = await loadNodeContext(parsed.data.mapId, parsed.data.nodeId);
  if (!ctx) return NextResponse.json({ error: "Concept not found." }, { status: 404 });

  try {
    const out = await callJSON({
      userId: user.id,
      schema: LessonSchema,
      system: LESSON_SYSTEM,
      parts: [{ text: lessonUserText(ctx) }],
      cacheKey: `lesson:v1:${ctx.map.id}:${ctx.node.id}:${ctx.memories.join("|").length}`,
      cacheTtlH: 24 * 7,
    });
    const check = out.check.map((q, i) => tidyMCQ(q, `${user.id}:${ctx.node.id}:l${i}`)).filter((q) => q !== null);
    return NextResponse.json({ ...out, check, cites: validCites(out.cites, ctx.pageText) });
  } catch (e) {
    const { body, status } = aiErrorResponse(e);
    return NextResponse.json(body, { status });
  }
}
