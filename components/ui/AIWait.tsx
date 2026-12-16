"use client";

import { useEffect, useState } from "react";
import { Lightbulb, LoaderCircle } from "lucide-react";
import type { AIPhase } from "@/lib/ai/progress";

const messages: Partial<Record<AIPhase, string>> = {
  cache: "Looking for a saved result…",
  cached: "Found a matching result.",
  checking: "Checking the response…",
  correcting: "The answer needs a correction. Asking again…",
  busy: "The model is overloaded. Trying another request…",
  rate: "The provider is rate limiting requests. Retrying…",
  timeout: "That request timed out. Trying again…",
  backup: "Trying the free NVIDIA model through OpenRouter…",
  local: "Building a starter map from your notes…",
  fallback: "Switching to another available model…",
  saving: "Saving your concept map…",
};

const tips = [
  "Try explaining the idea in one sentence without looking at your notes.",
  "Think of one example where the rule works and one where it doesn’t.",
  "Which earlier idea would you need to explain this to a friend?",
];

/** Time only changes the study tip and elapsed time. The server owns the work status. */
export function AIWait({ label, phase, compact = false }: { label: string; phase?: AIPhase; compact?: boolean }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  const text = phase && messages[phase] || label;
  return (
    <div className={compact ? "grid gap-3" : "card grid gap-5 p-5 sm:p-7 max-w-2xl"}>
      <div className="flex items-center gap-3">
        <LoaderCircle className="animate-spin shrink-0 text-indigo" size={19} aria-hidden />
        <p key={text} role="status" className="build-label font-bold">{text}</p>
        {elapsed >= 5 && <span aria-hidden className="text-sm tabular-nums text-muted ml-auto">{elapsed}s</span>}
      </div>
      {!compact && <div className="grid gap-3" aria-hidden>
        <div className="skeleton h-5 w-4/5" />
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-3 w-2/3" />
        <div className="skeleton mt-3 h-12 w-full" />
      </div>}
      {elapsed >= 7 && <div className="flex items-start gap-2 text-muted text-sm">
        <Lightbulb size={17} className="mt-0.5 shrink-0" aria-hidden />
        <p>{elapsed >= 24 && <strong>Still waiting for the result. You can leave this tab open. </strong>}{tips[Math.floor((elapsed - 7) / 16) % tips.length]}</p>
      </div>}
    </div>
  );
}
