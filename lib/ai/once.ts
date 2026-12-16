import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { AIError, aiErrorResponse } from "./client";
import { progressResponse, type Report } from "./progress";

// Include the student and operation. Only a hash and random lease ID reach ai_cache.
export function operationKey(user: string, route: string, data: unknown) {
  return "running:" + createHash("sha256").update(JSON.stringify([user, route, data])).digest("hex");
}

const active = new Map<string, Promise<unknown>>();

async function lease<T>(key: string, work: () => Promise<T>) {
  const db = createAdminSupabase();
  const id = randomUUID();
  const row = { key, value: { id }, expires_at: new Date(Date.now() + 310_000).toISOString() };
  const claim = await db.from("ai_cache").insert(row);
  if (claim.error?.code === "23505") {
    // Take over only expired leases, even if two instances see the same stale row.
    const { data, error } = await db.from("ai_cache").update(row).eq("key", key)
      .lt("expires_at", new Date().toISOString()).select("key").maybeSingle();
    if (error) throw error;
    if (!data) throw new AIError("pending");
  } else if (claim.error) throw claim.error;
  try {
    return await work();
  } finally {
    const { error } = await db.from("ai_cache").delete().eq("key", key).eq("value->>id", id);
    if (error) console.warn("AI lease will expire automatically");
  }
}

export async function once<T>(key: string, work: () => Promise<T>): Promise<T> {
  const prior = active.get(key);
  if (prior) return prior as Promise<T>;
  const promise = lease(key, work);
  active.set(key, promise);
  try { return await promise; }
  finally { active.delete(key); }
}

export function aiResponse(req: Request, user: string, data: unknown, run: (report: Report) => Promise<Response>) {
  const key = operationKey(user, new URL(req.url).pathname, [data, req.headers.get("x-backtrack-backup") === "yes"]);
  return progressResponse(req, async report => {
    try {
      const result = await once(key, async () => {
        const response = await run(report);
        return { status: response.status, body: await response.json() };
      });
      return Response.json(result.body, { status: result.status });
    } catch (e) {
      const { body, status } = aiErrorResponse(e);
      return Response.json(body, { status });
    }
  });
}
