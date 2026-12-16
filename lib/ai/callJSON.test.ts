import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { AIError, callJSON, setAIDepsForTests, type AIDeps, type ModelReply } from "./client";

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
  };
  return { deps, calls: () => calls, usage };
}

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

  // Breaks if one over-long text throws away an otherwise good answer.
  it("shortens an over-long text instead of rejecting the whole answer", async () => {
    const f = makeDeps([{ text: '{"note":"a long sentence goes here"}' }]);
    setAIDepsForTests(f.deps);
    const out = await callJSON({ ...base, schema: z.object({ note: z.string().max(12) }) });
    expect(out.note.length).toBeLessThanOrEqual(12);
    expect(f.calls()).toBe(1);
  });
});
