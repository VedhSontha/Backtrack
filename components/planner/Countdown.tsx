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

/** A fixed locale, so the server and the browser write the same words ("Tue 22 Dec"). */
export function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

/** The day of a timestamp, worked out in the browser so it is the student's own day, not the server's. */
export function LocalDay({ iso }: { iso: string }) {
  const text = useSyncExternalStore(noop, () => formatDay(iso), () => null);
  return <>{text ?? "\u00a0"}</>;
}
