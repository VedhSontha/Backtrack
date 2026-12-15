import type { Mastery } from "@/lib/graph/types";

export type TopicStatus = "not_started" | "in_progress" | "done";

export function subjectProgress(topics: { status: TopicStatus | string }[], mastery: Mastery[] = []) {
  const total = topics.length;
  const done = topics.filter((t) => t.status === "done").length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const masteredPct = mastery.length ? Math.round((mastery.filter((m) => m === "green").length / mastery.length) * 100) : 0;
  return { done, total, pct, masteredPct };
}
