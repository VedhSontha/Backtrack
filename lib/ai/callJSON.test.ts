import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { AIError, aiErrorResponse, callJSON, setAIDepsForTests, type AIDeps, type ModelReply } from "./client";

const schema = z.object({ answer: z.number() });

function makeDeps(replies: (ModelReply | Error)[]) {
  const usage = new Map<string, number>();
  const cache = new Map<string, unknown>();
  let calls = 0;
  const deps: AIDeps = {
    generate: async () => {
      const r = replies[Math.min(calls, replies.length - 1)];
      calls++;
      if (r instanceof Error) throw r;
      return r;
    },
    store: {
      bump: async (userId) => {
        const v = (usage.get(userId) ?? 0) + 1;
        usage.set(userId, v);
        return v;
      },
      isGuest: async (userId) => userId.startsWith("guest"),
      cacheGet: async (k) => cache.get(k),
      cacheSet: async (k, v) => void cache.set(k, v),
    },
    sleep: async () => {},
    models: ["only-model"],
  };
  return { deps, calls: () => calls, usage };
}

/** Deps with several models, each answering from its own script; records which models were asked. */
function makeModelDeps(script: Record<string, (ModelReply | Error)[]>) {
  const asked: string[] = [];
  const seen = new Map<string, number>();
  const base = makeDeps([]);
  const deps: AIDeps = {
    ...base.deps,
    models: Object.keys(script),
    generate: async (req) => {
      asked.push(req.model);
      const list = script[req.model];
      const n = seen.get(req.model) ?? 0;
      seen.set(req.model, n + 1);
      const r = list[Math.min(n, list.length - 1)];
      if (r instanceof Error) throw r;
      return r;
    },
  };
  return { deps, asked };
}

const outOfQuota = () => Object.assign(new Error("429 quota"), { status: 429, daily: true });
const busy = () => Object.assign(new Error("503 high demand"), { status: 503 });
const good = { text: '{"answer": 4}' };

const rateLimited = () => Object.assign(new Error("429"), { status: 429 });
const base = { userId: "user-1", schema, system: "s", parts: [{ text: "q" }] };

describe("callJSON", () => {
  beforeEach(() => setAIDepsForTests(null));

  it("retries once after invalid JSON", async () => {
    const f = makeDeps([{ text: "not json" }, { text: '{"answer": 4}' }]);
    setAIDepsForTests(f.deps);
    await expect(callJSON(base)).resolves.toEqual({ answer: 4 });
    expect(f.calls()).toBe(2);
  });

  it("gives up after two invalid replies", async () => {
    setAIDepsForTests(makeDeps([{ text: '{"answer":"four"}' }]).deps);
    await expect(callJSON(base)).rejects.toMatchObject({ code: "invalid" });
  });

  it("reports a safety block", async () => {
    setAIDepsForTests(makeDeps([{ text: undefined, blocked: true }]).deps);
    const err = await callJSON(base).catch((e) => e);
    expect(err).toBeInstanceOf(AIError);
    expect(err.code).toBe("blocked");
  });

  it("reports busy after two rate limits", async () => {
    const f = makeDeps([rateLimited(), rateLimited()]);
    setAIDepsForTests(f.deps);
    await expect(callJSON(base)).rejects.toMatchObject({ code: "busy" });
    expect(f.calls()).toBe(2);
  });

  it("stops a guest at 50 calls a day without calling the model", async () => {
    const f = makeDeps([{ text: '{"answer":1}' }]);
    f.usage.set("guest-1", 50);
    setAIDepsForTests(f.deps);
    await expect(callJSON({ ...base, userId: "guest-1" })).rejects.toMatchObject({ code: "limit" });
    expect(f.calls()).toBe(0);
  });

  it("serves a repeated cacheKey from the cache", async () => {
    const f = makeDeps([{ text: '{"answer":7}' }]);
    setAIDepsForTests(f.deps);
    await callJSON({ ...base, cacheKey: "k1" });
    await expect(callJSON({ ...base, cacheKey: "k1" })).resolves.toEqual({ answer: 7 });
    expect(f.calls()).toBe(1);
  });

  it("does not count cache hits against the daily limit", async () => {
    const f = makeDeps([{ text: '{"answer":7}' }]);
    setAIDepsForTests(f.deps);
    await callJSON({ ...base, cacheKey: "k2" });
    await callJSON({ ...base, cacheKey: "k2" });
    expect(f.usage.get("user-1")).toBe(1);
  });

  // Breaks if the strict format goes back to Gemini, which refuses it ("too many states for serving").
  it("sends Gemini the answer format without length, count or range limits", async () => {
    let sent: unknown;
    const f = makeDeps([{ text: '{"note":"ok","answer":3}' }]);
    setAIDepsForTests({
      ...f.deps,
      generate: async (req) => {
        sent = req.jsonSchema;
        return { text: '{"note":"ok","answer":3}' };
      },
    });
    await callJSON({ ...base, schema: z.object({ note: z.string().max(5), answer: z.number().int().max(10) }) });
    const text = JSON.stringify(sent);
    for (const k of ["maxLength", "maximum", "minimum"]) expect(text).not.toContain(`"${k}"`);
    expect(text).toContain('"note"');
  });

  // Breaks if a model that is out of today's quota (or busy) fails the request instead of handing it to the next model.
  it("moves on to the next model when one is out of quota or busy, without waiting", async () => {
    const f = makeModelDeps({ a: [outOfQuota()], b: [busy()], c: [good] });
    setAIDepsForTests(f.deps);
    await expect(callJSON(base)).resolves.toEqual({ answer: 4 });
    expect(f.asked).toEqual(["a", "b", "c"]);
  });

  // Breaks if students see "busy, try in a minute" when the day's allowance is really gone, or "used up" when it isn't.
  it("says today's allowance is used up only when every model is out of quota", async () => {
    const f = makeModelDeps({ a: [outOfQuota()], b: [outOfQuota()] });
    setAIDepsForTests(f.deps);
    await expect(callJSON(base)).rejects.toMatchObject({ code: "quota" });
    expect(f.asked).toEqual(["a", "b"]);
    const g = makeModelDeps({ a: [outOfQuota()], b: [busy()] });
    setAIDepsForTests(g.deps);
    await expect(callJSON(base)).rejects.toMatchObject({ code: "busy" });
  });

  // Breaks if every request keeps knocking on a model that has already run out for the day.
  it("skips a model that ran out of quota on the following requests", async () => {
    const f = makeModelDeps({ a: [outOfQuota()], b: [good] });
    setAIDepsForTests(f.deps);
    await callJSON(base);
    await callJSON(base);
    expect(f.asked).toEqual(["a", "b", "b"]);
  });

  // Breaks if one unavailable model (a 404, say) stops the request while other models could still answer.
  it("moves on when a model fails in any other way, and reports the most useful problem", async () => {
    const gone = () => Object.assign(new Error("404 model not found"), { status: 404 });
    const f = makeModelDeps({ a: [gone()], b: [good] });
    setAIDepsForTests(f.deps);
    await expect(callJSON(base)).resolves.toEqual({ answer: 4 });
    const g = makeModelDeps({ a: [outOfQuota()], b: [gone()] });
    setAIDepsForTests(g.deps);
    await expect(callJSON(base)).rejects.toMatchObject({ code: "quota" });
    const h = makeModelDeps({ a: [gone()], b: [gone()] });
    setAIDepsForTests(h.deps);
    await expect(callJSON(base)).rejects.toMatchObject({ code: "api" });
  });

  it("reports the used-up allowance with its own message, as a 429", () => {
    const r = aiErrorResponse(new AIError("quota"));
    expect(r.status).toBe(429);
    expect(r.body.error).toMatch(/used up/i);
  });

  // Breaks if one over-long text throws away an otherwise good answer.
  it("shortens an over-long text instead of rejecting the whole answer", async () => {
    const f = makeDeps([{ text: '{"note":"a long sentence goes here"}' }]);
    setAIDepsForTests(f.deps);
    const out = await callJSON({ ...base, schema: z.object({ note: z.string().max(12) }) });
    expect(out.note.length).toBeLessThanOrEqual(12);
    expect(f.calls()).toBe(1);
  });
});
