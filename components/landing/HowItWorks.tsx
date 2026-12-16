"use client";

import { useState } from "react";
import { ScanSearch } from "lucide-react";
import { StepObject } from "./StepObject";

const FLOW = [
  { title: "Drop your notes", body: "A PDF or pasted text. Backtrack reads it in your browser and keeps the file private." },
  { title: "See the map", body: "Every concept as a node, foundations first, coloured by how well you know it." },
  { title: "Find the root cause", body: "A few questions, each with a 'how sure are you?' tap. It digs down only where you're shaky." },
  { title: "Learn the missing piece", body: "A short lesson from your own notes, with a worked example and three quick checks." },
  { title: "Teach it back", body: "Explain it to a curious classmate (typed or spoken). It notices what you skipped." },
  { title: "Find the flaw", body: "Spot the planted mistake in a worked solution. Passing marks the concept understood." },
  { title: "Keep it", body: "One-question checks after 1, 3, 7 and 14 days, so what you fixed stays fixed." },
];

/** The loop as a quiet list beside one lit object for the step in focus. */
export function HowItWorks() {
  const [at, setAt] = useState(0);
  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-start">
      <ol className="border-t border-line order-2 lg:order-1">
        {FLOW.map((f, i) => (
          <li key={f.title} className="border-b border-line">
            <button
              type="button"
              className={`group w-full text-left grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 py-4 transition-colors ${i === at ? "text-ink" : "text-ink-2 hover:text-ink"}`}
              onMouseEnter={() => setAt(i)}
              onFocus={() => setAt(i)}
              onClick={() => setAt(i)}
              aria-pressed={i === at}
            >
              <span className={`font-display text-lg font-extrabold tabular-nums ${i === at ? "text-indigo" : "text-muted"}`} aria-hidden>{i + 1}</span>
              <span>
                <span className="block font-display text-xl font-extrabold">{f.title}</span>
                <span className={`grid transition-[grid-template-rows,opacity] duration-300 ease-swift ${i === at ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                  <span className="overflow-hidden text-muted pt-1">{f.body}</span>
                </span>
              </span>
            </button>
          </li>
        ))}
        <li className="py-4 grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3">
          <ScanSearch size={20} className="mt-1 text-muted" aria-hidden />
          <span>
            <span className="block font-display text-xl font-extrabold">Or start from a mistake</span>
            <span className="block text-muted pt-1">Snap a question you got wrong. Mistake X-ray finds the exact line and the belief behind it, then starts the loop from there.</span>
          </span>
        </li>
      </ol>
      <div className="order-1 lg:order-2 lg:sticky lg:top-8">
        <StepObject step={at} label={FLOW[at].title} />
      </div>
    </div>
  );
}
