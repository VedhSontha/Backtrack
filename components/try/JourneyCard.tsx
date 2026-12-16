import type { Journey } from "@/lib/journey";

/** The end of the demo: before, practised and after, all from the student's own answers. */
export function JourneyCard({ j, nextLabel, onNext, success }: { j: Journey; nextLabel: string | null; onNext: () => void; success?: React.ReactNode }) {
  return (
    <section className="reveal print-card p-6 sm:p-8 rotate-[-0.4deg]" aria-labelledby="journey-h">
      <h2 id="journey-h" className={success ? "sr-only" : "font-display text-[clamp(30px,4.4vw,46px)] font-extrabold leading-[1.05]"}>{j.headline}</h2>
      {success}
      <dl className="mt-5 grid gap-x-5 gap-y-3 sm:grid-cols-[7.5rem_1fr] text-[1.05rem]">
        <dt className="font-bold">Before</dt>
        <dd className="max-sm:-mt-2">
          {j.before}
          {j.why && <span className="block mt-1 text-muted">From your answers: {j.why}</span>}
        </dd>
        <dt className="font-bold">Practised</dt>
        <dd className="max-sm:-mt-2">{j.practised}</dd>
        <dt className="font-bold">After</dt>
        <dd className="max-sm:-mt-2">
          <ul className="grid gap-1">
            {j.after.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </dd>
      </dl>
      {j.note && <p className="mt-5 rounded-2xl bg-paper-2 p-4 font-semibold">{j.note}</p>}
      {nextLabel && <button className="btn btn-primary mt-5" onClick={onNext}>{nextLabel}</button>}
    </section>
  );
}
