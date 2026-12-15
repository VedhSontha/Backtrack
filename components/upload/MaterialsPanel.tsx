"use client";

import type { MaterialRow } from "@/lib/db/types";

// Placeholder until Task 5 (upload + map building) replaces it.
export function MaterialsPanel({ materials }: { subjectId: string; materials: MaterialRow[]; hasMap: boolean; topicTitles: string[] }) {
  return (
    <p className="mt-3 text-muted">
      {materials.length ? `${materials.length} file(s) uploaded.` : "Upload your notes (PDF or photos) to build a concept map."}
    </p>
  );
}
