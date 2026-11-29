import { addDays, toISODate } from "./dates";

export type XpLog = { completed_at: string; sets_completed: number };

/** 100 XP per finished workout + 5 per completed set. Rest never costs XP. */
export function totalXp(logs: XpLog[]): number {
  return logs.reduce((a, l) => a + 100 + 5 * Math.max(0, l.sets_completed), 0);
}

const RANKS = ["Novice", "Mover", "Athlete", "Challenger", "Elite", "Legend"];

/** Level n needs 250·n·(n−1)/2 total XP, so each level costs 250 more than the last. */
export function levelInfo(xp: number) {
  let level = 1;
  while (250 * ((level + 1) * level) / 2 <= xp) level++;
  const floor = (250 * level * (level - 1)) / 2;
  const next = (250 * (level + 1) * level) / 2;
  return { level, rank: RANKS[Math.min(RANKS.length - 1, Math.floor((level - 1) / 3))], into: xp - floor, needed: next - floor };
}

/** Consecutive days with a workout; planned rest days keep the streak alive, and an empty today doesn't break it. */
export function dayStreak(logs: { completed_at: string }[], restDays: string[], now = new Date()): number {
  const worked = new Set(logs.map((l) => toISODate(new Date(l.completed_at))));
  const rest = new Set(restDays);
  let d = new Date(now);
  if (!worked.has(toISODate(d))) d = addDays(d, -1);
  let n = 0;
  for (let i = 0; i < 3650; i++) {
    const k = toISODate(d);
    if (worked.has(k)) n++;
    else if (!rest.has(k)) break;
    d = addDays(d, -1);
  }
  return n;
}
