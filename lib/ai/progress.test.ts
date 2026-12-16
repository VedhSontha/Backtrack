import { describe, expect, it, vi } from "vitest";
import { progressResponse, progressType, readProgress } from "./progress";

const request = () => new Request("https://example.org", { headers: { accept: progressType } });

describe("AI progress", () => {
  it("keeps plain JSON, including HTTP errors, for old clients", async () => {
    const result = Response.json({ error: "Too busy" }, { status: 429 });
    expect(await progressResponse(new Request("https://example.org"), async () => result)).toBe(result);
    expect(await readProgress(result, vi.fn())).toBe(result);
  });

  it("delivers a retry before completion and preserves a terminal error", async () => {
    const seen: string[] = [];
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const response = await progressResponse(request(), async (report) => {
      report("generating");
      report("busy");
      await gate;
      return Response.json({ code: "quota" }, { status: 429 });
    });
    const result = await readProgress(response, (p) => { seen.push(p); if (p === "busy") release(); });
    expect(seen).toEqual(["generating", "busy"]);
    expect(result.status).toBe(429);
    expect(await result.json()).toEqual({ code: "quota" });
  });

  it("handles packet boundaries and split Unicode characters", async () => {
    const bytes = new TextEncoder().encode('{"phase":"checking"}\n{"status":200,"result":{"name":"गति → Δ"}}\n');
    const body = new ReadableStream({ start(c) {
      for (const byte of bytes) c.enqueue(Uint8Array.of(byte));
      c.close();
    } });
    const report = vi.fn();
    const result = await readProgress(new Response(body, { headers: { "content-type": progressType } }), report);
    expect(report).toHaveBeenCalledWith("checking");
    expect(await result.json()).toEqual({ name: "गति → Δ" });
  });

  it("never treats a disconnected stream as a completed result", async () => {
    const partial = new Response('{"phase":"saving"}\n', { headers: { "content-type": progressType } });
    await expect(readProgress(partial, vi.fn())).rejects.toThrow("connection closed");
  });
});
