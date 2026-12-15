import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Contours } from "@/components/landing/Contours";

export type JourneyStep = "rootcause" | "lesson" | "teachback" | "flaw" | "retest";
const STEPS: { key: JourneyStep; label: string }[] = [
  { key: "rootcause", label: "Find the cause" },
  { key: "lesson", label: "Learn it" },
  { key: "teachback", label: "Explain it" },
  { key: "flaw", label: "Spot the flaw" },
  { key: "retest", label: "Try the original again" },
];

/** Where the student is in the loop: five steps, the current one named. Always visible while learning. */
export function JourneySteps({ current, targetName }: { current: JourneyStep; targetName?: string | null }) {
  const at = STEPS.findIndex((s) => s.key === current);
  const label = (s: (typeof STEPS)[number]) => (s.key === "retest" && targetName ? `Back to ${targetName}` : s.label);
  return (
    <nav aria-label="Your progress through this concept" className="mt-6 max-w-2xl">
      <p className="text-sm text-muted">
        Step {at + 1} of {STEPS.length} · <span className="font-bold text-ink">{label(STEPS[at])}</span>
      </p>
      <ol className="mt-2 grid grid-cols-5 gap-1.5">
        {STEPS.map((s, i) => (
          <li key={s.key} aria-current={i === at ? "step" : undefined}>
            <span className={`block h-1.5 rounded-full ${i < at ? "bg-mint" : i === at ? "bg-mint journey-now" : "bg-ink/10"}`} aria-hidden />
            <span className={`mt-1.5 hidden md:block text-xs ${i === at ? "text-ink font-bold" : "text-muted"}`}>
              <span className="sr-only">{i < at ? "Done: " : i === at ? "Now: " : "Later: "}</span>
              {label(s)}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** The plum band at the top of every learning screen, matching the dashboard and landing. */
export function LearnHeader({
  mapId,
  mapTitle,
  kicker,
  title,
  status,
  step,
  targetName,
}: {
  mapId: string;
  mapTitle: string;
  kicker: string;
  title: string;
  status?: React.ReactNode;
  step: JourneyStep;
  targetName?: string | null;
}) {
  return (
    <header className="relative isolate overflow-clip bg-sand text-ink px-5 md:px-10 pt-4 pb-7">
      <Contours />
      <Link href={`/app/map/${mapId}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted min-h-11 hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> {mapTitle} <span aria-hidden>·</span> <span className="text-indigo">{kicker}</span>
      </Link>
      <h1 className="mt-2 font-display text-[clamp(32px,4.6vw,56px)] font-extrabold leading-[0.95] tracking-[-0.035em]">{title}</h1>
      {status && <p className="mt-2 flex items-center gap-2 text-ink-2">{status}</p>}
      <JourneySteps current={step} targetName={targetName} />
    </header>
  );
}
