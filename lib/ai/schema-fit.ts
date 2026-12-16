/**
 * Gemini refuses answer formats with many length, count and range limits ("too many states for serving"),
 * so it gets the same format without them; each limit is written into that field's description instead.
 * The original schema checks the unmodified answer, including answers from the cache.
 */

type Json = Record<string, unknown>;

const LIMITS = new Set(["maxLength", "minLength", "maxItems", "minItems", "minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum"]);
/** zod gives every whole number a ±(2^53 − 1) range; that isn't a real limit, so it isn't written into descriptions. */
const NO_LIMIT = Number.MAX_SAFE_INTEGER;

const isObj = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

function limitInWords(s: Json): string | null {
  const n = (k: string) => (typeof s[k] === "number" && Math.abs(s[k] as number) < NO_LIMIT ? (s[k] as number) : undefined);
  if (s.type === "string") {
    const hi = n("maxLength");
    return hi === undefined ? null : `at most ${hi} characters`;
  }
  const [lo, hi] = s.type === "array" ? [n("minItems"), n("maxItems")] : [n("minimum"), n("maximum")];
  const unit = s.type === "array" ? " items" : "";
  if (lo !== undefined && hi !== undefined) return lo === hi ? `exactly ${lo}${unit}` : s.type === "array" ? `${lo} to ${hi}${unit}` : `from ${lo} to ${hi}`;
  if (hi !== undefined) return `at most ${hi}${unit}`;
  if (lo !== undefined) return `at least ${lo}${unit}`;
  return null;
}

/** The format sent to Gemini: the same fields, types, required lists, choices and descriptions, without limits. */
export function forGemini(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(forGemini);
  if (!isObj(schema)) return schema;
  const out: Json = {};
  for (const [k, v] of Object.entries(schema)) {
    if (LIMITS.has(k)) continue;
    if (k === "properties" && isObj(v)) out[k] = Object.fromEntries(Object.entries(v).map(([name, s]) => [name, forGemini(s)]));
    else if (k === "enum" || k === "required" || k === "const") out[k] = v;
    else out[k] = forGemini(v);
  }
  const words = limitInWords(schema);
  if (words) out.description = typeof schema.description === "string" ? `${schema.description} (${words})` : `(${words})`;
  return out;
}
