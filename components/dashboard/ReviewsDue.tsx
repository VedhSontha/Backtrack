import Link from "next/link";
import { CalendarCheck, ArrowRight } from "lucide-react";
import type { DueReview } from "@/lib/db/reviews";

export function ReviewsDue({ due }: { due: DueReview[] }) {
  if (!due.length) return null;
  return (
    <section className="card p-5 mt-6 flex flex-wrap items-center gap-4" aria-labelledby="due-h">
      <span className="grid place-items-center size-12 rounded-2xl bg-sun" aria-hidden><CalendarCheck /></span>
      <div className="flex-1 min-w-48">
        <h2 id="due-h" className="text-xl font-extrabold">{due.length} quick {due.length === 1 ? "check" : "checks"} due</h2>
        <p className="text-muted">{due.slice(0, 3).map((d) => d.name).join(", ")}{due.length > 3 ? "…" : ""}. About {due.length} min. Keeps what you fixed from slipping.</p>
      </div>
      <Link href="/app/review" className="btn btn-primary">Start <ArrowRight size={18} aria-hidden /></Link>
    </section>
  );
}
