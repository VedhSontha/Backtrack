/**
 * Gemini refuses answer formats with many length, count and range limits ("too many states for serving"),
 * so it gets the same format without them; each limit is written into that field's description instead.
 * Its answer is then tidied against the full format before the usual strict check in callJSON.
 */

type Json = Record<string, unknown>;

const LIMITS = new Set(["maxLength", "minLength", "maxItems", "minItems", "minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum"]);
/** zod gives every whole number a ±(2^53 − 1) range; that isn't a real limit, so it isn't written into descriptions. */
const NO_LIMIT = Number.MAX_SAFE_INTEGER;
/** Lists that hold answers or positions. Cutting them could drop the right option, the planted mistake or the broken line, so they are only ever checked. */
const NEVER_CUT = new Set(["options", "steps", "lines"]);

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

/** Shortens text that is over its limit at a word, ending with an ellipsis. */
function clip(s: string, max: number): string {
  if (s.length <= max) return s;
  if (max < 2) return s.slice(0, max);
  const cut = s.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space >= max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/**
 * Tidies a model answer against the full format: over-long text is shortened, over-long lists are cut (except
 * answer lists), and fractional numbers are clamped into range. Whole numbers (indexes, pages) are left as they
 * are, so a wrong index still fails the strict check instead of quietly pointing at another answer.
 */
export function fitToSchema(value: unknown, schema: unknown, key?: string): unknown {
  if (!isObj(schema)) return value;
  if (typeof value === "string") return typeof schema.maxLength === "number" ? clip(value, schema.maxLength) : value;
  if (typeof value === "number") {
    if (schema.type !== "number") return value;
    let v = value;
    if (typeof schema.minimum === "number") v = Math.max(schema.minimum, v);
    if (typeof schema.maximum === "number") v = Math.min(schema.maximum, v);
    return v;
  }
  if (Array.isArray(value)) {
    const items = value.map((x) => fitToSchema(x, schema.items));
    const max = schema.maxItems;
    return typeof max === "number" && items.length > max && !(key && NEVER_CUT.has(key)) ? items.slice(0, max) : items;
  }
  if (isObj(value) && isObj(schema.properties)) {
    const props = schema.properties;
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, k in props ? fitToSchema(v, props[k], k) : v]));
  }
  return value;
}
