/** Only public, finite states go over the wire. Never stream raw model replies or prompts. */
export const progressType = "application/x-ndjson";
export type AIPhase = "cache" | "cached" | "generating" | "checking" | "correcting" | "busy" | "fallback" | "backup" | "timeout" | "rate" | "local" | "saving";
export type Report = (phase: AIPhase) => void;

type Packet = { phase: AIPhase } | { status: number; result: unknown };

/** Opt-in progress. Existing JSON callers still receive their original body and HTTP status. */
export function progressResponse(req: Request, run: (report: Report) => Promise<Response>) {
  if (req.headers.get("accept") !== progressType) return run(() => {});
  let cancelled = false;
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (data: Packet) => {
        if (!cancelled) controller.enqueue(encoder.encode(JSON.stringify(data) + "\n"));
      };
      try {
        const response = await run((phase) => send({ phase }));
        send({ status: response.status, result: await response.json() });
      } catch {
        send({ status: 500, result: { error: "Something went wrong. Try again." } });
      } finally {
        if (!cancelled) controller.close();
      }
    },
    cancel() { cancelled = true; },
  });
  return new Response(stream, { headers: { "Content-Type": progressType, "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" } });
}

/** The terminal packet carries the original status, including validation and quota failures. */
export async function readProgress(response: Response, report: Report): Promise<Response> {
  if (!response.headers.get("content-type")?.includes(progressType) || !response.body) return response;
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      pending += value ?? "";
      const lines = pending.split("\n");
      pending = done ? "" : lines.pop()!;
      for (const line of lines) {
        if (!line.trim()) continue;
        const packet: Packet = JSON.parse(line);
        if ("phase" in packet) report(packet.phase);
        else return Response.json(packet.result, { status: packet.status });
      }
      if (done) throw new Error("The connection closed before the result arrived. Please try again.");
    }
  } finally {
    reader.releaseLock();
  }
}

export function backupAllowed() {
  try { return window.sessionStorage.getItem("backtrack.openrouter") === "yes"; }
  catch { return false; }
}

const sending = new Map<string, Promise<Response>>();

export async function postAI(url: string, data: unknown, report?: Report) {
  const backup = backupAllowed();
  const payload = JSON.stringify(data);
  const key = JSON.stringify([url, backup, payload]);
  const prior = sending.get(key);
  if (prior) return (await prior).clone();
  const request = fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-backtrack-backup": backup ? "yes" : "no", accept: report ? progressType : "application/json" },
    body: payload,
  }).then(response => report ? readProgress(response, report) : response);
  sending.set(key, request);
  try { return (await request).clone(); }
  finally { sending.delete(key); }
}
