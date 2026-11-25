import { addDays, toISODate } from "./dates";

/**
 * Assign program sessions (already in program order) to calendar dates,
 * using only the user's chosen weekdays (0=Sun..6=Sat) and skipping rest days.
 */
export function planDates(
  count: number,
  start: Date,
  workoutDays: number[],
  restDays: Set<string> = new Set(),
): string[] {
  const days = workoutDays.length ? workoutDays : [1, 3, 5];
  const out: string[] = [];
  let d = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  let guard = 0;
  while (out.length < count && guard < 3650) {
    const iso = toISODate(d);
    if (days.includes(d.getDay()) && !restDays.has(iso)) out.push(iso);
    d = addDays(d, 1);
    guard++;
  }
  return out;
}

export type Orderable = { week: number; position: number };
export function programOrder<T extends Orderable>(a: T, b: T) {
  return a.week - b.week || a.position - b.position;
}
