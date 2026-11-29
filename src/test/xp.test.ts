import { describe, expect, it } from "vitest";
import { dayStreak, levelInfo, totalXp } from "@/lib/xp";

const at = (d: string) => ({ completed_at: `${d}T12:00:00`, sets_completed: 0 });
const now = new Date("2026-11-29T15:00:00");

describe("xp", () => {
  it("awards 100 per workout plus 5 per set", () => {
    expect(totalXp([{ completed_at: "2026-11-01T10:00:00", sets_completed: 4 }])).toBe(120);
  });
  it("levels up at 250 then 750 XP", () => {
    expect(levelInfo(249).level).toBe(1);
    expect(levelInfo(250).level).toBe(2);
    expect(levelInfo(750).level).toBe(3);
  });
  it("planned rest days don't break the streak", () => {
    expect(dayStreak([at("2026-11-29"), at("2026-11-27")], ["2026-11-28"], now)).toBe(2);
  });
  it("an unplanned missed day ends the streak", () => {
    expect(dayStreak([at("2026-11-29"), at("2026-11-27")], [], now)).toBe(1);
  });
  it("not training yet today keeps yesterday's streak", () => {
    expect(dayStreak([at("2026-11-28")], [], now)).toBe(1);
  });
});
