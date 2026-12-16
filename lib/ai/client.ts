import { z } from "zod";
import { fitToSchema, forGemini } from "./schema-fit";

export type AIPart = { text: string } | { image: { base64: string; mediaType: string } };
export type AIErrorCode = "blocked" | "invalid" | "busy" | "limit" | "quota" | "api";

const MESSAGES: Record<AIErrorCode, string> = {
  blocked: "The AI declined to answer that one. Try rewording it.",
  invalid: "The AI gave a muddled answer. Try again.",
  busy: "The free AI is busy right now. Wait a minute and try again.",
  limit: "You've reached today's AI limit. It resets tomorrow; everything you've made is saved.",
  quota: "Today's free AI allowance is used up. It resets once a day, and everything you've made is saved.",
  api: "Couldn't reach the AI. Check your connection and try again.",
};

export class AIError extends Error {
  code: AIErrorCode;
  userMessage: string;
  constructor(code: AIErrorCode, detail?: string) {
    super(detail ?? code);
    this.code = code;
    this.userMessage = MESSAGES[code];
  }
}

export type ModelReply = { text: string | undefined; blocked?: boolean };
export type GenerateRequest = { model: string; system: string; parts: AIPart[]; jsonSchema: unknown };

export interface AIDeps {
  /** Models to try in order. Each has its own daily quota, so falling back multiplies the free allowance. */
  models: string[];
  /** Throws `{ status: 429, daily: true }` when a model is out of its daily quota, `{ status: 503 | 429 }` when it's busy. */
  generate(req: GenerateRequest): Promise<ModelReply>;
  store: {
    bump(userId: string): Promise<number>;
    isGuest(userId: string): Promise<boolean>;
    cacheGet(key: string): Promise<unknown | undefined>;
    cacheSet(key: string, value: unknown, ttlHours: number): Promise<void>;
  };
  sleep(ms: number): Promise<void>;
}

let testDeps: AIDeps | null = null;
export function setAIDepsForTests(deps: AIDeps | null) {
  testDeps = deps;
  outOfQuota.clear();
}

/** Models that ran out of their daily quota, and when to try them again (the quota resets once a day; check hourly). */
const outOfQuota = new Map<string, number>();
const QUOTA_PAUSE_MS = 60 * 60 * 1000;

async function deps(): Promise<AIDeps> {
  if (testDeps) return testDeps;
  const mod = await import("./live");
  return mod.liveDeps();
}

function limitFor(guest: boolean) {
  const v = Number(guest ? process.env.AI_DAILY_LIMIT_GUEST : process.env.AI_DAILY_LIMIT_USER);
  return Number.isFinite(v) && v > 0 ? v : guest ? 50 : 150;
}

/**
 * One structured AI call: cache → daily limit → models in order → validated result. Each model gets one retry
 * on a bad answer. A model that is out of today's quota or busy hands over to the next one straight away; if
 * any was only busy, the whole list is tried once more after a short wait.
 */
export async function callJSON<T>(opts: {
  userId: string;
  schema: z.ZodType<T>;
  system: string;
  parts: AIPart[];
  cacheKey?: string;
  cacheTtlH?: number;
}): Promise<T> {
  const d = await deps();

  if (opts.cacheKey) {
    const hit = await d.store.cacheGet(opts.cacheKey);
    if (hit !== undefined) {
      const ok = opts.schema.safeParse(hit);
      if (ok.success) return ok.data;
    }
  }

  const used = await d.store.bump(opts.userId);
  if (used > limitFor(await d.store.isGuest(opts.userId))) throw new AIError("limit");

  // Gemini gets the format without its limits (it refuses strict ones); the answer is tidied against the full format.
  const fullSchema = z.toJSONSchema(opts.schema, { target: "draft-7" });
  const jsonSchema = forGemini(fullSchema);
  // If every model fails, report the most useful problem: busy (try again soon) > out of quota > a muddled
  // answer > unreachable.
  const RANK: Partial<Record<AIErrorCode, number>> = { busy: 4, quota: 3, invalid: 2, api: 1 };
  let lastProblem: AIErrorCode | null = null;
  let detail: string | undefined;
  const note = (p: AIErrorCode) => {
    if (!lastProblem || (RANK[p] ?? 0) > (RANK[lastProblem] ?? 0)) lastProblem = p;
  };

  // Skip models already known to be out of quota today; if that's all of them, try them all (it may have reset).
  const now = Date.now();
  const fresh = d.models.filter((m) => (outOfQuota.get(m) ?? 0) <= now);
  const chain = fresh.length ? fresh : d.models;
  const spent = new Set<string>();

  for (let round = 0; round < 2; round++) {
    let sawBusy = false;
    for (const model of chain) {
      if (spent.has(model)) continue;
      for (let attempt = 0; attempt < 2; attempt++) {
        let reply: ModelReply;
        try {
          reply = await d.generate({ model, system: opts.system, parts: opts.parts, jsonSchema });
        } catch (e) {
          const err = e as { status?: number; daily?: boolean };
          if (err.status === 429 && err.daily) {
            spent.add(model);
            outOfQuota.set(model, Date.now() + QUOTA_PAUSE_MS);
            note("quota");
            break;
          }
          if (err.status === 429 || err.status === 503) {
            sawBusy = true;
            note("busy");
            break;
          }
          // Anything else (a model that isn't available, a network error): this model is out for this request.
          spent.add(model);
          note("api");
          detail = e instanceof Error ? e.message : String(e);
          break;
        }
        if (reply.blocked) throw new AIError("blocked");
        let parsed: unknown;
        try {
          parsed = JSON.parse(reply.text ?? "");
        } catch {
          note("invalid");
          continue;
        }
        const ok = opts.schema.safeParse(fitToSchema(parsed, fullSchema));
        if (!ok.success) {
          note("invalid");
          continue;
        }
        if (opts.cacheKey) await d.store.cacheSet(opts.cacheKey, ok.data, opts.cacheTtlH ?? 24 * 7);
        return ok.data;
      }
    }
    // Busy is usually brief: one more pass after a short wait. Out of quota or bad answers won't change.
    if (!sawBusy) break;
    if (round === 0) await d.sleep(2500);
  }
  throw new AIError(lastProblem ?? "invalid", detail);
}

/** Converts any error from an AI route into a JSON response body + status. */
export function aiErrorResponse(e: unknown): { body: { error: string; code: string }; status: number } {
  if (e instanceof AIError) {
    const status = e.code === "limit" || e.code === "busy" || e.code === "quota" ? 429 : e.code === "blocked" ? 422 : 502;
    return { body: { error: e.userMessage, code: e.code }, status };
  }
  console.error(e);
  return { body: { error: "Something went wrong. Try again.", code: "api" }, status: 500 };
}
