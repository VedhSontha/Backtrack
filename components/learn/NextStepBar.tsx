import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { STEP_LABEL, stepHref, type FlowStep } from "@/lib/flow";

/** The single "what now" button at the end of every learning feature. */
export function NextStepBar({ mapId, step, nodeName, target, note }: { mapId: string; step: FlowStep; nodeName: string; target?: string | null; note?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-card text-ink ring-1 ring-ink/10 p-4 sm:p-5">
      <div className="flex-1 min-w-52">
        <p className="font-display text-xl font-extrabold">
          {STEP_LABEL[step.feature]}: <span className="text-indigo">{nodeName}</span>
        </p>
        {note && <p className="text-sm text-muted mt-0.5">{note}</p>}
      </div>
      <Link href={stepHref(mapId, step, target)} className="btn btn-primary">
        Go <ArrowRight size={18} aria-hidden />
      </Link>
    </div>
  );
}
