import { expect, it } from "vitest";
import { coachReply } from "../lib/coach";
it("prioritizes pain safety over workout recommendations", () => {
  expect(coachReply("workout with knee pain", null, [], 0)).toContain("Don't train through pain");
});
it("uses actual workout history", () => {
  expect(coachReply("my progress", null, [], 12)).toContain("12 completed workouts");
});
it("uses selected training days without changing schedules", () => {
  expect(coachReply("my schedule", { goal: "Strength", experience: "Beginner", workout_days: [1, 3], equipment: ["Bodyweight"] }, [], 0)).toContain("Monday, Wednesday");
});