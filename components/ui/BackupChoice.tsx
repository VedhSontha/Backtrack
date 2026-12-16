"use client";

import { useSyncExternalStore } from "react";
import { backupAllowed } from "@/lib/ai/progress";

function subscribe(update: () => void) {
  window.addEventListener("backtrack-backup", update);
  return () => window.removeEventListener("backtrack-backup", update);
}

export function BackupChoice() {
  const enabled = useSyncExternalStore(subscribe, backupAllowed, () => false);
  return (
    <label className="flex items-start gap-2 text-xs leading-relaxed text-muted">
      <input type="checkbox" className="mt-1 shrink-0 accent-plum" checked={enabled} onChange={e => {
        try {
          sessionStorage.setItem("backtrack.openrouter", e.target.checked ? "yes" : "no");
          window.dispatchEvent(new Event("backtrack-backup"));
        } catch { e.target.checked = false; }
      }} />
      <span>Allow the free NVIDIA backup via OpenRouter in this tab if Gemini fails. Notes, answers and photos may be logged for model improvement. Only use non-confidential material without personal details.</span>
    </label>
  );
}
