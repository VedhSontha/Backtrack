import { z } from "zod";
import { forGemini } from "./schema-fit";
import type { AIPhase, Report } from "./progress";

export type AIPart = { text: string } | { image: { base64: string; mediaType: string } };
export type AIErrorCode = "blocked" | "invalid" | "busy" | "limit" | "quota" | "api" | "timeout" | "rate" | "cancelled" | "pending";

const MESSAGES: Record<AIErrorCode, string> = {
  blocked: "The AI declined to answer that one. Try rewording it.",
  invalid: "The AI returned an incomplete or inconsistent answer. Try again.",
  timeout: "The AI took too long to respond. Try again.",
  rate: "Too many AI requests at once. Wait a minute before retrying.",
  cancelled: "The request was cancelled.",
  pending: "This request is already running. Check the original tab before retrying.",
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
export type GenerateRequest = { model: string; system: string; parts: AIPart[]; jsonSchema: unknown; signal: AbortSignal; timeoutMs: number };

export interface AIDeps {
  /** Models to try in order. Each has its own daily quota, so falling back multiplies the free allowance. */
  models: string[];
  backup?: string;
  /** Throws `{ status: 429, daily: true }` when a model is out of its daily quota, `{ status: 503 | 429 }` when it's busy. */
  generate(req: GenerateRequest): Promise<ModelReply>;
  store: {
    bump(userId: string): Promise<number>;
    isGuest(userId: string): Promise<boolean>;
    cacheGet(key: string): Promise<unknown | undefined>;
    cacheSet(key: string, value: unknown, ttlHours: number): Promise<void>;
  };
  sleep(ms: number, signal?: AbortSignal): Promise<void>;
}

let testDeps: AIDeps | null = null;
export function setAIDepsForTests(deps: AIDeps | null) {
  testDeps = deps;
  outOfQuota.clear();
  coolingUntil.clear();
}

/** Models that ran out of their daily quota, and when to try them again (the quota resets once a day; check hourly). */
const outOfQuota = new Map<string, number>();
const QUOTA_PAUSE_MS = 60 * 60 * 1000;

// A slow model can cost a whole class the same wait on every question. Prefer healthy models
// on this warm instance, retaining the configured order among equals and all fallbacks.
const coolingUntil = new Map<string, number>();
function readyFirst(models: string[]) {
  const now = Date.now();
  const cooldown = (m: string) => Math.max(0, (coolingUntil.get(m) ?? 0) - now);
  return [...models].sort((a, b) => cooldown(a) - cooldown(b));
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

// Start the clock at route entry. Leave 30 seconds for persistence and returning the response.
export function aiBudget(signal?: AbortSignal, large = false, allowBackup = false) {
  return { deadline: Date.now() + 270_000, attemptMs: large ? 60_000 : 40_000, signal, allowBackup };
}
type Budget = ReturnType<typeof aiBudget>;

function remaining(budget: Budget) {
  const ms = budget.deadline - Date.now();
  if (budget.signal?.aborted) throw new AIError("cancelled");
  if (ms <= 0) throw new AIError("timeout");
  return ms;
}

// Also race the deadline locally in case a transport ignores cancellation while reading the body.
async function generate(d: AIDeps, budget: Budget, request: Omit<GenerateRequest, "signal" | "timeoutMs">) {
  const timeoutMs = Math.min(remaining(budget), budget.attemptMs);
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const timer = setTimeout(cancel, timeoutMs);
  budget.signal?.addEventListener("abort", cancel, { once: true });
  const expired = new Promise<never>((_, reject) => {
    controller.signal.addEventListener("abort", () => reject(new AIError("timeout")), { once: true });
  });
  try {
    return await Promise.race([expired, d.generate({ ...request, timeoutMs, signal: controller.signal })]);
  } finally {
    clearTimeout(timer);
    budget.signal?.removeEventListener("abort", cancel);
  }
}

// Send the validation rules, never the rejected answer or a student's notes, as correction instructions.
function feedback(error: z.ZodError) {
  return error.issues.slice(0, 5).map((issue) => `${issue.path.join(".") || "response"}: ${issue.message}`).join("\n");
}

const TRANSIENT = new Set([408, 429, 500, 502, 503, 504, 529]);

function failure(model: string, e: unknown) {
  const err = e as { status?: number; daily?: boolean; name?: string } | null;
  if (err?.status === 429 && err.daily) {
    outOfQuota.set(model, Date.now() + QUOTA_PAUSE_MS);
    return "quota";
  }
  const timeout = err?.status === 408 || err?.status === 504 || err?.name === "TimeoutError" ||
    err?.name === "AbortError" || (e instanceof AIError && e.code === "timeout");
  if (timeout || TRANSIENT.has(err?.status ?? 0) || e instanceof TypeError) {
    coolingUntil.set(model, Date.now() + (timeout ? 300_000 : 30_000));
    return timeout ? "timeout" : err?.status === 429 ? "rate" : e instanceof TypeError ? "network" : "busy";
  }
  return "api";
}

/** Cache and fresh results must pass the same structural and feature-specific checks. */
export async function callJSON<T>(opts: {
  userId: string;
  schema: z.ZodType<T>;
  system: string;
  parts: AIPart[];
  cacheKey?: string;
  cacheTtlH?: number;
  budget?: Budget;
  report?: Report;
  repair?: (value: unknown) => unknown;
}): Promise<T> {
  const budget = opts.budget ?? aiBudget();
  remaining(budget);
  const d = await deps();
  if (opts.cacheKey) {
    opts.report?.("cache");
    const hit = await d.store.cacheGet(opts.cacheKey);
    if (hit !== undefined) {
      const ok = opts.schema.safeParse(hit);
      if (ok.success) {
        opts.report?.("cached");
        return ok.data;
      }
    }
  }

  const models = [...d.models];
  if (d.backup && budget.allowBackup) models.splice(1, 0, d.backup);
  const chain = models.filter((m) => (outOfQuota.get(m) ?? 0) <= Date.now());
  if (!chain.length) throw new AIError(models.length ? "quota" : "api");
  remaining(budget);
  const used = await d.store.bump(opts.userId);
  if (used > limitFor(await d.store.isGuest(opts.userId))) throw new AIError("limit");

  const jsonSchema = forGemini(z.toJSONSchema(opts.schema, { target: "draft-7" }));
  let correction = "";
  let phase: AIPhase = "generating";
  let failed = false;
  let transient: AIErrorCode = "busy";
  // Keep a provider outage from occupying the whole serverless function.
  if (opts.budget) budget.deadline = Math.min(budget.deadline, Date.now() + (budget.attemptMs > 40_000 ? 105_000 : 75_000));
  let pending = readyFirst(chain);
  // Two extra calls per operation, shared between corrections and retries across all models.
  let extras = 2;
  const corrected = new Set<string>();
  for (let round = 0; pending.length; round++) {
    if (round > 0) {
      if (!extras) break;
      // Equal jitter, with a one-second cap on the first retry and two on the second.
      const delay = Math.round(500 * 2 ** (round - 1) * (1 + Math.random()));
      if (remaining(budget) <= delay) throw new AIError(transient);
      try {
        await d.sleep(delay, budget.signal);
      } catch (e) {
        remaining(budget);
        throw e;
      }
      pending = readyFirst(pending);
    }

    const retry: string[] = [];
    for (const model of pending) {
      if (round > 0 && !extras) throw new AIError(transient);
      if (round > 0) extras--;
      for (;;) {
        const system = correction
          ? `${opts.system}\n\nRegenerate the complete JSON response. Fix these validation errors:\n${correction}`
          : opts.system;
        let reply: ModelReply;
        opts.report?.(model === d.backup ? "backup" : phase);
        try {
          reply = await generate(d, budget, { model, system, parts: opts.parts, jsonSchema });
        } catch (e) {
          remaining(budget);
          const problem = failure(model, e);
          if (!testDeps) console.warn("AI attempt failed", { model, reason: problem });
          phase = "fallback";
          if (problem === "api") failed = true;
          else if (problem !== "quota") {
            transient = problem === "network" ? "api" : problem;
            phase = problem === "timeout" ? "timeout" : problem === "rate" ? "rate" : "busy";
            retry.push(model);
          }
          break; // Try the next available model before waiting on a busy one.
        }

        remaining(budget);
        if (reply.blocked) throw new AIError("blocked");
        coolingUntil.delete(model);
        opts.report?.("checking");
        let parsed: unknown;
        try {
          parsed = JSON.parse(reply.text ?? "");
        } catch {
          parsed = undefined;
        }
        let ok = opts.schema.safeParse(parsed);
        if (!ok.success && opts.repair) {
          const repaired = opts.schema.safeParse(opts.repair(parsed));
          if (repaired.success) ok = repaired;
          else console.warn("Map validation failed", parsed === undefined ? "invalid_json" :
            ok.error.issues.slice(0, 4).map(i => ({ path: i.path.join("."), code: i.code })));
        }
        if (ok.success) {
          if (opts.cacheKey) await d.store.cacheSet(opts.cacheKey, ok.data, opts.cacheTtlH ?? 24 * 7);
          return ok.data;
        }
        correction = parsed === undefined ? "Return a complete, valid JSON object without markdown." : feedback(ok.error);
        if (!testDeps) console.warn("AI response rejected", { model, reason: parsed === undefined ? "json" : "validation" });
        phase = "correcting";
        if (model === models[0] && d.backup && budget.allowBackup && pending.includes(d.backup)) break;
        if (!extras || corrected.has(model)) break;
        corrected.add(model);
        extras--;
      }
    }
    pending = retry;
  }
  if (pending.length) throw new AIError(transient);
  if (correction) throw new AIError("invalid");
  throw new AIError(failed ? "api" : "quota");
}

/** Converts any error from an AI route into a JSON response body + status. */
export function aiErrorResponse(e: unknown): { body: { error: string; code: string }; status: number } {
  if (e instanceof AIError) {
    const status = { limit: 429, rate: 429, busy: 503, quota: 429, blocked: 422, timeout: 504, cancelled: 499, pending: 409, invalid: 502, api: 502 }[e.code];
    if (!testDeps) console.warn("AI request failed", { code: e.code, status });
    return { body: { error: e.userMessage, code: e.code }, status };
  }
  console.error("AI operation failed outside model generation");
  return { body: { error: "Something went wrong. Try again.", code: "api" }, status: 500 };
}
