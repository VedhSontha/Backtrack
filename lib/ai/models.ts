/** Which Gemini models the app asks, in order, and how to tell a model that is out of its daily free quota. */

/** Tried after the main model when it is out of its daily free quota or busy: each model has its own quota. */
const DEFAULT_FALLBACKS = "gemini-3.7-flash,gemini-3.6-flash,gemini-3.5-flash,gemini-3.5-flash-lite";

/** The main model (GEMINI_MODEL), then the fallbacks (GEMINI_FALLBACK_MODELS, comma-separated; empty turns them off). */
export function modelChain(env: Record<string, string | undefined>): string[] {
  const list = [env.GEMINI_MODEL || "gemini-3.8-flash", ...(env.GEMINI_FALLBACK_MODELS ?? DEFAULT_FALLBACKS).split(",")];
  return [...new Set(list.map((m) => m.trim()).filter(Boolean))];
}

/** True for Gemini's "out of today's quota" error (as opposed to a per-minute limit or a busy model). */
export function isDailyQuota(e: unknown): boolean {
  const err = e as { status?: number; message?: string } | null;
  return err?.status === 429 && /PerDay/i.test(String(err.message ?? ""));
}
