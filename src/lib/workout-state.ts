import { z } from "zod";

export const setEntrySchema = z.object({ reps: z.number().int().min(0).nullable(), hold: z.number().int().min(0).nullable() });
export const playerStateSchema = z.object({
  logId: z.string().uuid(), startedAt: z.number(), exIdx: z.number().int().min(0),
  done: z.record(z.string(), z.array(setEntrySchema)), skipped: z.array(z.string()),
  phase: z.enum(["work", "rest"]), pausedAt: z.number().nullable(), pausedMs: z.number().min(0),
});
export type PlayerState = z.infer<typeof playerStateSchema>;
export type SetEntry = z.infer<typeof setEntrySchema>;

export function newPlayerState(): PlayerState {
  return { logId: crypto.randomUUID(), startedAt: Date.now(), exIdx: 0, done: {}, skipped: [], phase: "work", pausedAt: null, pausedMs: 0 };
}

export function holdResult(duration: number, remaining: number): number {
  return Math.max(0, Math.min(duration, duration - remaining));
}

export const finishWorkoutSchema = z.object({
  id: z.string().uuid(), sessionId: z.string().uuid(), scheduledId: z.string().uuid().nullable(),
  startedAt: z.string().datetime(), durationSeconds: z.number().int().min(0),
  sets: z.array(z.object({ session_exercise_id: z.string().uuid(), set_number: z.number().int().min(1), reps: z.number().int().min(0).nullable(), hold_seconds: z.number().int().min(0).nullable() })).min(1),
});