import { z } from "zod";

export const trainingPreferencesSchema = z.object({
  goal: z.enum(["Strength", "Muscle building", "Endurance", "Mobility"]),
  experience: z.enum(["Beginner", "Intermediate", "Advanced"]),
  workout_days: z.array(z.number().int().min(0).max(6)).min(1).max(7).refine(days => new Set(days).size === days.length),
  equipment: z.array(z.enum(["Bodyweight", "Dumbbells", "Resistance bands", "Full gym"])).min(1),
});
export type TrainingPreferences = z.infer<typeof trainingPreferencesSchema>;