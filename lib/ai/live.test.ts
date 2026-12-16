import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { liveDeps } from "./live";
import type { GenerateRequest } from "./client";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminSupabase: () => ({}) }));

// Exercise the installed Gemini SDK and intercept the network boundary, including its retry logic.
describe("Gemini transport", () => {
  const request: GenerateRequest = {
    model: "gemini-test", system: "Transcribe", parts: [{ image: { mediaType: "image/png", base64: "YWJj" } }],
    jsonSchema: { type: "object" }, timeoutMs: 40_000, signal: new AbortController().signal,
  };
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "test-only");
    vi.stubGlobal("fetch", fetchMock.mockReset());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("forwards the actual image and deadline, letting callJSON own all retries", async () => {
    fetchMock.mockImplementation(async () => Response.json({ error: { code: 503, message: "busy" } }, { status: 503 }));
    await expect(liveDeps().generate(request)).rejects.toMatchObject({ status: 503 });
    expect(fetchMock).toHaveBeenCalledOnce();
    const init = fetchMock.mock.calls[0][1]!;
    expect(new Headers(init.headers).get("x-server-timeout")).toBe("40");
    expect(JSON.parse(String(init.body)).contents[0].parts[0]).toEqual({ inlineData: { mimeType: "image/png", data: "YWJj" } });
  });

  it("passes cancellation through the SDK to the HTTP request", async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation(async (_, init) => {
      expect(init?.signal?.aborted).toBe(false);
      controller.abort();
      expect(init?.signal?.aborted).toBe(true);
      throw new DOMException("Cancelled", "AbortError");
    });
    await expect(liveDeps().generate({ ...request, signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("distinguishes daily quota responses from brief rate limits", async () => {
    for (const kind of ["PerDay", "PerMinute"]) {
      const error = { code: 429, message: "limit", details: [{ violations: [{ quotaId: "GenerateRequests" + kind }] }] };
      fetchMock.mockResolvedValueOnce(Response.json({ error }, { status: 429 }));
      const failure = await liveDeps().generate(request).catch((e) => e);
      expect(failure.status).toBe(429);
      expect(Boolean(failure.daily)).toBe(kind === "PerDay");
    }
  });
});
