import type { Mastery } from "@/lib/graph/types";

const ORDER: { key: Mastery; label: string }[] = [
  { key: "green", label: "understood" },
  { key: "amber", label: "shaky" },
  { key: "gap", label: "gaps" },
  { key: "untested", label: "not checked yet" },
];

/** How much of a map the student actually knows: one bar, four honest counts. */
export function MasteryStrip({ counts, tone = "light" }: { counts: Record<Mastery, number> & { total: number }; tone?: "light" | "dark" }) {
  const total = Math.max(1, counts.total);
  const pct = Math.round((counts.green / total) * 100);
  return (
    <figure className="grid gap-2">
      <figcaption className={`flex items-baseline justify-between gap-3 text-sm ${tone === "dark" ? "text-muted" : "text-muted"}`}>
        <span>
          <strong className={`font-display text-2xl font-extrabold ${tone === "dark" ? "text-ink" : "text-ink"}`}>{pct}%</strong> of this map understood
        </span>
        <span>{counts.total} concepts</span>
      </figcaption>
      <div className={`progress-enter flex h-3 overflow-hidden rounded-full ${tone === "dark" ? "bg-ink/5" : "bg-paper-2"}`} role="img" aria-label={ORDER.map((o) => `${counts[o.key]} ${o.label}`).join(", ")}>
        {ORDER.map((o) =>
          counts[o.key] ? <span key={o.key} className="h-full transition-[flex-grow] duration-700 ease-swift" style={{ flexGrow: counts[o.key], background: `var(--m-${o.key})` }} /> : null,
        )}
      </div>
      <ul className={`flex flex-wrap gap-x-4 gap-y-1 text-sm ${tone === "dark" ? "text-muted" : "text-muted"}`} aria-hidden>
        {ORDER.map((o) => (
          <li key={o.key} className="inline-flex items-center gap-1.5">
            <span className="dot" style={{ background: `var(--m-${o.key})` }} /> {counts[o.key]} {o.label}
          </li>
        ))}
      </ul>
    </figure>
  );
}
