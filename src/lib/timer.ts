/** A countdown that survives navigation: stores an absolute end time while running. */
export type TimerState = { duration: number; endsAt: number | null; remaining: number };

export const createTimer = (duration: number): TimerState => ({ duration, endsAt: null, remaining: duration });
export function remainingOf(t: TimerState, now = Date.now()): number {
  if (t.endsAt === null) return t.remaining;
  return Math.max(0, Math.ceil((t.endsAt - now) / 1000));
}
export const isRunning = (t: TimerState) => t.endsAt !== null;
export function start(t: TimerState, now = Date.now()): TimerState {
  if (t.endsAt !== null) return t;
  const rem = t.remaining > 0 ? t.remaining : t.duration;
  return { ...t, remaining: rem, endsAt: now + rem * 1000 };
}
export function pause(t: TimerState, now = Date.now()): TimerState {
  if (t.endsAt === null) return t;
  return { ...t, remaining: remainingOf(t, now), endsAt: null };
}
export const reset = (t: TimerState): TimerState => createTimer(t.duration);
export function formatClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}
