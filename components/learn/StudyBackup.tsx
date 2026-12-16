"use client";

import { useState, useTransition } from "react";
import { loadPractice } from "@/app/app/map/practice";
import type { Practice } from "@/lib/ai/practice";
import { BackupChoice } from "@/components/ui/BackupChoice";

const prompts = {
  diagnostic: "Explain this topic from memory. Check the foundations below to locate the first idea you can't explain.",
  review: "Recall the definition and give an example before revealing the answer.",
  lesson: "Read the definition, cover it, then describe one real example and one counterexample.",
  teachback: "Compare your explanation with the map. What did you miss? Rewrite it using a concrete example.",
  flaw: "One of these descriptions was taken from another concept. Which one doesn't match?",
};

export function StudyBackup({ mapId, nodeId, mode }: { mapId: string; nodeId: string; mode: keyof typeof prompts }) {
  const [card, setCard] = useState<Practice | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const [pick, setPick] = useState<string>();
  const other = card?.contrast;
  return (
    <div className="grid gap-3 w-full text-ink font-normal">
      {!card && <button type="button" className="btn btn-soft justify-self-start" disabled={pending} onClick={() => start(async () => {
        try {
          const result = await loadPractice(mapId, nodeId);
          setCard(result);
          setFailed(!result);
        } catch { setFailed(true); }
      })}>{pending ? "Loading saved concept…" : "Practise from my map without AI"}</button>}
      {failed && <p>Couldn’t load your saved map. Check your connection.</p>}
      {card && <section className="grid gap-3 rounded-xl bg-paper-2 p-4">
        <h3 className="font-bold">{card.name} · Self-check</h3>
        <p>{mode === "flaw" && !other ? prompts.review : prompts[mode]}</p>
        {mode === "flaw" && other && <>
          {[card.summary, other.summary].sort().map(text =>
            <button className="btn btn-soft text-left" key={text} onClick={() => setPick(text)}>{text}</button>)}
          {pick && <p role="status">{pick === other.summary ? "Correct." : "That description matches the topic."} The other concept is {other.name}.</p>}
        </>}
        <details open={mode === "lesson" || mode === "teachback"}>
          <summary className="font-semibold cursor-pointer">Map definition</summary>
          <p>{card.summary}</p>
          {!!card.pages.length && <p className="text-sm">Notes · p. {card.pages.join(", ")}</p>}
        </details>
        {card.basics.map(b => <details key={b.name}><summary className="cursor-pointer">Foundation · {b.name}</summary>{b.summary}</details>)}
        <p className="text-sm">Practice only. This won’t change mastery or revision dates.</p>
      </section>}
      {mode !== "teachback" && <BackupChoice />}
    </div>
  );
}
