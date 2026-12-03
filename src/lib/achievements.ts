import { startOfWeek, toISODate } from "./dates";

export type LogLite = { completed_at: string };

/** Consecutive Monday-weeks (ending this week, or last week if this week is empty) with ≥1 workout. */
export function weekStreak(logs: LogLite[], now = new Date()): number {
  const weeks = new Set(logs.map((l) => toISODate(startOfWeek(new Date(l.completed_at)))));
  let cursor = startOfWeek(now);
  if (!weeks.has(toISODate(cursor))) cursor = new Date(cursor.getTime() - 7 * 864e5);
  let n = 0;
  while (weeks.has(toISODate(startOfWeek(cursor)))) {
    n++;
    cursor = new Date(cursor.getTime() - 7 * 864e5);
  }
  return n;
}

export function bestWeekCount(logs: LogLite[]): number {
  const m = new Map<string, number>();
  for (const l of logs) {
    const k = toISODate(startOfWeek(new Date(l.completed_at)));
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return Math.max(0, ...m.values());
}

export type Achievement = { id: string; title: string; description: string; earned: boolean };

export function computeAchievements(input: {
  logs: LogLite[];
  programDone: number;
  programTotal: number;
  challengesCompleted: number;
  dayStreak?: number;
  setsLogged?: number;
  restDays?: number;
}): Achievement[] {
  const n = input.logs.length;
  const streak = weekStreak(input.logs);
  const pct = input.programTotal ? input.programDone / input.programTotal : 0;
  return [
    { id: "first", title: "First Session", description: "Complete your first workout", earned: n >= 1 },
    { id: "five", title: "Building Momentum", description: "Complete 5 workouts", earned: n >= 5 },
    { id: "ten", title: "Committed", description: "Complete 10 workouts", earned: n >= 10 },
    { id: "twentyfive", title: "Dedicated", description: "Complete 25 workouts", earned: n >= 25 },
    { id: "perfect-week", title: "Full Week", description: "Complete 3 workouts in one week", earned: bestWeekCount(input.logs) >= 3 },
    { id: "streak3", title: "Three-Week Rhythm", description: "Train at least once a week for 3 weeks", earned: streak >= 3 },
    { id: "halfway", title: "Halfway There", description: "Reach 50% of your program", earned: pct >= 0.5 },
    { id: "graduate", title: "Program Complete", description: "Finish every session of a program", earned: input.programTotal > 0 && pct >= 1 },
    { id: "day3", title: "Three in a Row", description: "Reach a 3-day streak", earned: (input.dayStreak ?? 0) >= 3 },
    { id: "day7", title: "Consistency Champ", description: "Reach a 7-day streak (planned rest days count)", earned: (input.dayStreak ?? 0) >= 7 },
    { id: "century", title: "Century Club", description: "Log 100 sets", earned: (input.setsLogged ?? 0) >= 100 },
    { id: "rest", title: "Rest Master", description: "Plan 5 recovery days", earned: (input.restDays ?? 0) >= 5 },
    { id: "challenger", title: "Challenger", description: "Complete a weekly challenge", earned: input.challengesCompleted >= 1 },
  ];
}

export type ChallengeLite = {
  goal_type: string;
  exercise_id: string | null;
  start_date: string;
  end_date: string;
  target: number;
};
export type SetLite = { exercise_id: string | null; reps: number | null; hold_seconds: number | null; created_at: string };

export function challengeProgress(c: ChallengeLite, logs: LogLite[], sets: SetLite[]): number {
  const inRange = (iso: string) => {
    const d = toISODate(new Date(iso));
    return d >= c.start_date && d <= c.end_date;
  };
  if (c.goal_type === "workouts") return logs.filter((l) => inRange(l.completed_at)).length;
  const rel = sets.filter((s) => inRange(s.created_at) && (!c.exercise_id || s.exercise_id === c.exercise_id));
  if (c.goal_type === "reps") return rel.reduce((a, s) => a + (s.reps ?? 0), 0);
  return rel.reduce((a, s) => a + (s.hold_seconds ?? 0), 0);
}
