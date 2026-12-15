export type EventKind = "exam" | "quiz" | "deadline";

export interface PlannerEvent {
  id: string;
  kind: EventKind;
  title: string;
  starts_at: string;
  subject_id: string | null;
}

const DAY = 86_400_000;

function startOfLocalDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Whole calendar days from `now` to the event, in the viewer's local time zone. */
export function daysUntil(dateISO: string, now: Date): number {
  const a = startOfLocalDay(now).getTime();
  const b = startOfLocalDay(new Date(dateISO)).getTime();
  return Math.round((b - a) / DAY);
}

/** 6 weeks x 7 days covering the month, starting on `weekStartsOn` (0 = Sunday, 1 = Monday). */
export function monthGrid(year: number, month0: number, weekStartsOn: 0 | 1 = 1): Date[][] {
  const first = new Date(year, month0, 1);
  const offset = (first.getDay() - weekStartsOn + 7) % 7;
  const start = new Date(year, month0, 1 - offset);
  return Array.from({ length: 6 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + d)),
  );
}

/** Upcoming exams and quizzes (not deadlines), soonest first. */
export function nextExams<T extends Pick<PlannerEvent, "kind" | "starts_at">>(events: T[], now: Date, n: number): T[] {
  return events
    .filter((e) => e.kind !== "deadline" && daysUntil(e.starts_at, now) >= 0)
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
    .slice(0, n);
}

export function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function toDateKey(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/** ISO timestamp `days` days before now (server-side query helper). */
export function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * DAY).toISOString();
}
