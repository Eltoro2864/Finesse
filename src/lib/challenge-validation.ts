import { z } from "zod";

export const challengeFormSchema = z.object({
  title: z.string().trim().min(1), description: z.string(),
  goal_type: z.enum(["workouts", "reps", "hold"]),
  exercise_id: z.string().uuid().nullable(), target: z.number().int().positive(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  is_active: z.boolean(),
}).refine((value) => value.end_date >= value.start_date, { message: "End date must be on or after the start date.", path: ["end_date"] });