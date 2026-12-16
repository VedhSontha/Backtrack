import { describe, expect, it } from "vitest";
import { isDailyQuota, modelChain } from "./models";

describe("modelChain", () => {
  // Breaks if the app stops falling back, so one model's 20 requests a day is all it gets.
  it("puts the main model first, then the fallbacks: five models, about 100 free requests a day", () => {
    const chain = modelChain({});
    expect(chain[0]).toBe("gemini-3.8-flash");
    expect(chain.length).toBe(5);
    expect(new Set(chain).size).toBe(5);
  });

  it("follows GEMINI_MODEL and GEMINI_FALLBACK_MODELS, without repeats or blanks", () => {
    expect(modelChain({ GEMINI_MODEL: "m1", GEMINI_FALLBACK_MODELS: " m2, m1 ,, m3 " })).toEqual(["m1", "m2", "m3"]);
  });

  // Breaks if there's no way to turn the fallback off (for example, to test one model alone).
  it("turns the fallback off when GEMINI_FALLBACK_MODELS is empty", () => {
    expect(modelChain({ GEMINI_MODEL: "m1", GEMINI_FALLBACK_MODELS: "" })).toEqual(["m1"]);
  });
});

describe("isDailyQuota", () => {
  const quota = (id: string, status = 429) => Object.assign(new Error(`{"error":{"code":429,"details":[{"violations":[{"quotaId":"${id}"}]}]}}`), { status });

  // Breaks if a model that is out for the day keeps being asked, or a per-minute limit is mistaken for a day-long one.
  it("recognises the per-day free quota, and nothing else", () => {
    expect(isDailyQuota(quota("GenerateRequestsPerDayPerProjectPerModel-FreeTier"))).toBe(true);
    expect(isDailyQuota(quota("GenerateRequestsPerMinutePerProjectPerModel-FreeTier"))).toBe(false);
    expect(isDailyQuota(quota("GenerateRequestsPerDayPerProjectPerModel-FreeTier", 503))).toBe(false);
    expect(isDailyQuota(null)).toBe(false);
  });
});
