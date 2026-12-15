"use client";

import { useSyncExternalStore } from "react";
import { daysUntil } from "@/lib/planner";

// Countdown is computed in the browser so it uses the student's own time zone.
const noop = () => () => {};

export function Countdown({ iso, className }: { iso: string; className?: string }) {
  const days = useSyncExternalStore(noop, () => daysUntil(iso, new Date()), () => null);
  if (days === null) return <span className={className}>&nbsp;</span>;
  const text = days < 0 ? "Done" : days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;
  return <span className={className}>{text}</span>;
}

export function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}
