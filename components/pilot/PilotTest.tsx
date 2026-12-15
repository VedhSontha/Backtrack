"use client";

import { useState } from "react";

export type PublicQ = { id: string; prompt: string; options: string[] };

/** A plain multiple-choice test. No feedback is shown: scores are kept for the study. */
export function PilotTest({ title, intro, questions, onSubmit }: { title: string; intro: string; questions: PublicQ[]; onSubmit: (picks: Record<string, number>) => Promise<void> }) {
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const answered = questions.filter((q) => picks[q.id] !== undefined).length;

  return (
    <form
      className="grid gap-4 max-w-2xl"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await onSubmit(picks);
        } catch {
          setError("Couldn't save your answers. Check your connection and try again.");
          setBusy(false);
        }
      }}
    >
      <header>
        <h2 className="font-display text-3xl font-extrabold">{title}</h2>
        <p className="text-muted mt-1">{intro}</p>
      </header>
      {questions.map((q, i) => (
        <fieldset key={q.id} className="card p-5 grid gap-2">
          <legend className="sr-only">Question {i + 1}</legend>
          <p className="font-semibold"><span className="text-muted">{i + 1}.</span> {q.prompt}</p>
          {q.options.map((o, j) => (
            <label key={j} className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2 cursor-pointer ${picks[q.id] === j ? "border-ink bg-mint/30" : "border-line hover:border-ink/40"}`}>
              <input type="radio" name={q.id} checked={picks[q.id] === j} onChange={() => setPicks((p) => ({ ...p, [q.id]: j }))} className="accent-plum size-4" />
              <span>{o}</span>
            </label>
          ))}
        </fieldset>
      ))}
      {error && <p role="alert" className="font-semibold text-[#8a2443]">{error}</p>}
      <div className="flex items-center gap-3">
        <button className="btn btn-primary" disabled={busy || answered < questions.length}>{busy ? "Saving…" : "Submit answers"}</button>
        <span className="text-sm text-muted" aria-live="polite">{answered} of {questions.length} answered</span>
      </div>
    </form>
  );
}
