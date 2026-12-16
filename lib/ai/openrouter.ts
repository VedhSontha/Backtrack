import type { GenerateRequest, ModelReply } from "./client";

export const FREE_MODEL = "nvidia/nemotron-3.5-super-vl:free";

// Pin both the free variant and the per-unit ceilings. Never route to a paid alternative.
export async function openRouter(req: GenerateRequest, key: string): Promise<ModelReply> {
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST", signal: req.signal, redirect: "error", cache: "no-store",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: FREE_MODEL,
      provider: { require_parameters: true, max_price: { prompt: 0, completion: 0, request: 0, image: 0 } },
      messages: [
        { role: "system", content: req.system },
        { role: "user", content: req.parts.map(p => "text" in p ? { type: "text", text: p.text } :
          { type: "image_url", image_url: { url: "data:" + p.image.mediaType + ";base64," + p.image.base64 } }) },
      ],
      response_format: { type: "json_schema", json_schema: { name: "backtrack", strict: true, schema: req.jsonSchema } },
    }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data?.error) {
    const status = Number(data?.error?.code) || response.status;
    const message = String(data?.error?.message ?? "");
    if (status === 403 && /moderation|flagged|safety|content policy/i.test(message)) return { blocked: true, text: undefined };
    throw Object.assign(new Error("Backup unavailable"), {
      status, daily: status === 429 && /per.day|daily|free-models-per-day/i.test(message),
    });
  }
  const first = data?.choices?.[0];
  const blocked = first?.finish_reason === "content_filter" || Boolean(first?.message?.refusal);
  const text = first?.message?.content;
  return { blocked, text: typeof text === "string" && first?.finish_reason !== "length" ? text : undefined };
}
