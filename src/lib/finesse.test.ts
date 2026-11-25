import { describe, expect, it } from "vitest";
import { planDates } from "./schedule";
import { createTimer, start, pause, remainingOf, reset } from "./timer";
import { weekStreak, challengeProgress, computeAchievements } from "./achievements";

describe("scheduling", () => {
  it("only uses the user's chosen weekdays", () => {
    // 2026-11-23 is a Monday
    const d = planDates(4, new Date(2026, 10, 23), [2, 4]);
    expect(d).toEqual(["2026-11-24", "2026-11-26", "2026-12-01", "2026-12-03"]);
  });
  it("skips rest days without losing sessions", () => {
    const d = planDates(2, new Date(2026, 10, 23), [1, 3], new Set(["2026-11-23"]));
    expect(d).toEqual(["2026-11-25", "2026-11-30"]);
  });
});

describe("timer", () => {
  it("pauses and resumes keeping remaining time", () => {
    let t = start(createTimer(60), 0);
    expect(remainingOf(t, 10_000)).toBe(50);
    t = pause(t, 10_000);
    expect(remainingOf(t, 99_000)).toBe(50);
    t = start(t, 100_000);
    expect(remainingOf(t, 120_000)).toBe(30);
    expect(remainingOf(reset(t))).toBe(60);
  });
  it("never goes below zero", () => {
    expect(remainingOf(start(createTimer(5), 0), 60_000)).toBe(0);
  });
});

describe("progress", () => {
  it("counts consecutive training weeks", () => {
    const now = new Date(2026, 10, 25);
    const logs = [new Date(2026, 10, 24), new Date(2026, 10, 17), new Date(2026, 10, 10)].map((d) => ({ completed_at: d.toISOString() }));
    expect(weekStreak(logs, now)).toBe(3);
  });
  it("counts workouts only inside the challenge dates", () => {
    const c = { goal_type: "workouts", exercise_id: null, start_date: "2026-11-23", end_date: "2026-11-29", target: 3 };
    const logs = [new Date(2026, 10, 22, 12), new Date(2026, 10, 24, 12)].map((d) => ({ completed_at: d.toISOString() }));
    expect(challengeProgress(c, logs, [])).toBe(1);
  });
  it("awards first-session badge only after a completed workout", () => {
    const none = computeAchievements({ logs: [], programDone: 0, programTotal: 18, challengesCompleted: 0 });
    expect(none.find((a) => a.id === "first")?.earned).toBe(false);
  });
});
