import "server-only";
import { FREE_MODEL, openRouter } from "./openrouter";
import { setTimeout as delay } from "node:timers/promises";
import { GoogleGenAI, FinishReason } from "@google/genai";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { AIDeps } from "./client";
import { isDailyQuota, modelChain } from "./models";

let ai: GoogleGenAI | null = null;

export function liveDeps(): AIDeps {
  const key = process.env.GEMINI_API_KEY;
  const backup = process.env.OPENROUTER_API_KEY?.trim();
  const gemini = key ? (ai ??= new GoogleGenAI({ apiKey: key })) : null;
  const admin = createAdminSupabase();

  return {
    models: gemini ? modelChain(process.env) : [],
    backup: backup ? FREE_MODEL : undefined,
    async generate(req) {
      if (req.model === FREE_MODEL && backup) return openRouter(req, backup);
      if (!gemini) throw new Error("Gemini unavailable");
      const { model, system, parts, jsonSchema, signal, timeoutMs } = req;
      let res;
      try {
        res = await gemini.models.generateContent({
          model,
          contents: [
            {
              role: "user",
              parts: parts.map((p) => ("text" in p ? { text: p.text } : { inlineData: { data: p.image.base64, mimeType: p.image.mediaType } })),
            },
          ],
          config: {
            abortSignal: signal,
            // Only callJSON schedules retries. Otherwise one SDK request can consume the whole route.
            httpOptions: { timeout: timeoutMs, retryOptions: { attempts: 1 } },
            systemInstruction: system,
            responseMimeType: "application/json",
            responseJsonSchema: jsonSchema,
            temperature: 0.4,
          },
        });
      } catch (e) {
        // The free tier's per-day limit (quota id "...PerDay..."): mark it, so the call moves on and skips this model today.
        if (isDailyQuota(e)) throw Object.assign(e as object, { daily: true });
        throw e;
      }
      const finish = res.candidates?.[0]?.finishReason;
      const blocked = Boolean(res.promptFeedback?.blockReason) || /^(SAFETY|BLOCKLIST|PROHIBITED_CONTENT|SPII|IMAGE_SAFETY|RECITATION)$/.test(finish ?? "");
      if (finish === FinishReason.MAX_TOKENS) return { text: undefined };
      return { text: res.text, blocked };
    },
    store: {
      async bump(userId) {
        const { data, error } = await admin.rpc("bump_ai_usage", { p_user: userId });
        if (error) throw error;
        return data as number;
      },
      async isGuest(userId) {
        const { data } = await admin.auth.admin.getUserById(userId);
        return Boolean(data.user?.is_anonymous);
      },
      async cacheGet(k) {
        const { data } = await admin.from("ai_cache").select("value, expires_at").eq("key", k).maybeSingle();
        if (!data || new Date(data.expires_at) < new Date()) return undefined;
        return data.value;
      },
      async cacheSet(k, value, ttlHours) {
        await admin.from("ai_cache").upsert({ key: k, value, expires_at: new Date(Date.now() + ttlHours * 3_600_000).toISOString() });
      },
    },
    sleep: (ms, signal) => delay(ms, undefined, { signal }),
  };
}
