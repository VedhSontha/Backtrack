import { MASTERY_LABEL } from "@/lib/mastery";
import type { Mastery } from "@/lib/graph/types";

const ORDER: Mastery[] = ["untested", "green", "amber", "gap"];

export function Legend({ dark = false }: { dark?: boolean }) {
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1 text-sm ${dark ? "text-[#d9ccbd]" : "text-muted"}`} aria-label="Colour key">
      {ORDER.map((m) => (
        <li key={m} className="flex items-center gap-1.5">
          <span className="size-3 rounded-full" style={{ background: `var(--m-${m})` }} aria-hidden /> {MASTERY_LABEL[m]}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span className="size-3 rounded-full border-2 border-dashed border-current" aria-hidden /> Not in your notes
      </li>
    </ul>
  );
}
