import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { DueReview } from "@/lib/db/reviews";

/** A slim strip under the hero: due checks are quick, so they shouldn't compete with the main move. */
export function ReviewsDue({ due }: { due: DueReview[] }) {
  if (!due.length) return null;
  return (
    <section className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line py-4" aria-labelledby="due-h">
      <h2 id="due-h" className="font-display text-lg font-extrabold">
        {due.length} quick {due.length === 1 ? "check" : "checks"} due
      </h2>
      <p className="text-muted flex-1 min-w-48">
        {due.slice(0, 3).map((d) => d.name).join(", ")}{due.length > 3 ? "…" : ""} · about {due.length} min
      </p>
      <Link href="/app/review" className="inline-flex items-center gap-1.5 min-h-11 font-bold underline underline-offset-4">
        Do them now <ArrowRight size={16} aria-hidden />
      </Link>
    </section>
  );
}
