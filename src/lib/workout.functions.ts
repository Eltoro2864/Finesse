import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { finishWorkoutSchema } from "./workout-state";

export const finishWorkout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(finishWorkoutSchema)
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("finish_workout", {
      _id: data.id, _session_id: data.sessionId, _scheduled_id: data.scheduledId,
      _started_at: data.startedAt, _duration_seconds: data.durationSeconds, _sets: data.sets,
    });
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });