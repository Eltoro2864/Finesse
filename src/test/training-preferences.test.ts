import { describe, expect, it } from "vitest";
import { trainingPreferencesSchema } from "../lib/training-preferences";

const valid = { goal: "Strength", experience: "Beginner", workout_days: [1, 3, 5], equipment: ["Bodyweight"] };
describe("four-question onboarding", () => {
  it("accepts all four answers", () => expect(trainingPreferencesSchema.parse(valid)).toEqual(valid));
  it("requires at least one training day", () => expect(trainingPreferencesSchema.safeParse({ ...valid, workout_days: [] }).success).toBe(false));
  it("rejects duplicate weekdays", () => expect(trainingPreferencesSchema.safeParse({ ...valid, workout_days: [1, 1] }).success).toBe(false));
  it("requires available equipment", () => expect(trainingPreferencesSchema.safeParse({ ...valid, equipment: [] }).success).toBe(false));
});