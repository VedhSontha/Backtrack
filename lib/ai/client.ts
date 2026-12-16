import { z } from "zod";
import { fitToSchema, forGemini } from "./schema-fit";

export type AIPart = { text: string } | { image: { base64: string; mediaType: string } };
export type AIErrorCode = "blocked" | "invalid" | "busy" | "limit" | "api";

const MESSAGES: Record<AIErrorCode, string> = {
  blocked: "The AI declined to answer that one. Try rewording it.",
  invalid: "The AI gave a muddled answer. Try again.",
  busy: "The free AI is busy right now. Wait a minute and try again.",
  limit: "You've reached today's AI limit. It resets tomorrow; everything you've made is saved.",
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
export type GenerateRequest = { system: string; parts: AIPart[]; jsonSchema: unknown };

export interface AIDeps {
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
}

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
 * One structured AI call: cache → daily limit → model (with one retry on bad JSON or a 429) → validated result.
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
  let lastProblem: AIErrorCode = "invalid";

  for (let attempt = 0; attempt < 2; attempt++) {
    let reply: ModelReply;
    try {
      reply = await d.generate({ system: opts.system, parts: opts.parts, jsonSchema });
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 429 || status === 503) {
        lastProblem = "busy";
        if (attempt === 0) {
          await d.sleep(2500);
          continue;
        }
        throw new AIError("busy");
      }
      throw new AIError("api", e instanceof Error ? e.message : String(e));
    }
    if (reply.blocked) throw new AIError("blocked");
    let parsed: unknown;
    try {
      parsed = JSON.parse(reply.text ?? "");
    } catch {
      lastProblem = "invalid";
      continue;
    }
    const ok = opts.schema.safeParse(fitToSchema(parsed, fullSchema));
    if (!ok.success) {
      lastProblem = "invalid";
      continue;
    }
    if (opts.cacheKey) await d.store.cacheSet(opts.cacheKey, ok.data, opts.cacheTtlH ?? 24 * 7);
    return ok.data;
  }
  throw new AIError(lastProblem);
}

/** Converts any error from an AI route into a JSON response body + status. */
export function aiErrorResponse(e: unknown): { body: { error: string; code: string }; status: number } {
  if (e instanceof AIError) {
    const status = e.code === "limit" || e.code === "busy" ? 429 : e.code === "blocked" ? 422 : 502;
    return { body: { error: e.userMessage, code: e.code }, status };
  }
  console.error(e);
  return { body: { error: "Something went wrong. Try again.", code: "api" }, status: 500 };
}
