import { LevelCard } from "@/components/finesse/LevelCard";
import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { Award, Lock } from "lucide-react";
import { useChallenges, useMe, useRestDays, useSetLogs } from "@/lib/data";
import { dayStreak } from "@/lib/xp";
import { usePlanState } from "@/lib/plan-state";
import { challengeProgress, computeAchievements, weekStreak } from "@/lib/achievements";
import { addDays, startOfWeek, toISODate } from "@/lib/dates";
import { formatClock } from "@/lib/timer";
import { Card, Loading, PageHeader, ProgressBar, Stat } from "@/components/finesse/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/progress")({
  head: () => ({ meta: [{ title: "Progress — FINESSE" }, { name: "description", content: "Your private consistency and performance." }, { property: "og:title", content: "Progress — FINESSE" }, { property: "og:description", content: "Your private consistency and performance." }] }),
  component: ProgressPage,
});

function ProgressPage() {
  const s = usePlanState();
  const sets = useSetLogs();
  const ch = useChallenges();
  const rest = useRestDays();
  const me = useMe();
  const quiet = !!me.data?.profile?.quiet_mode;
  if (s.loading || sets.isLoading || ch.isLoading) return <Loading />;
  const logs = s.logs;
  const setRows = sets.data ?? [];
  const chDone = (ch.data?.list ?? []).filter((c) => ch.data?.joined.has(c.id) && challengeProgress(c, logs, setRows) >= c.target).length;
  const ach = computeAchievements({ logs, programDone: s.done, programTotal: s.total, challengesCompleted: chDone, dayStreak: dayStreak(logs, rest.data ?? []), setsLogged: setRows.length, restDays: (rest.data ?? []).length });

  const ws = startOfWeek(new Date());
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const start = addDays(ws, -7 * (7 - i));
    const a = toISODate(start), b = toISODate(addDays(start, 6));
    return { label: start.toLocaleDateString(undefined, { month: "short", day: "numeric" }), workouts: logs.filter((l) => { const d = toISODate(new Date(l.completed_at)); return d >= a && d <= b; }).length };
  });

  const records = new Map<string, { reps: number; hold: number }>();
  setRows.forEach((r) => {
    const cur = records.get(r.exercise_name) ?? { reps: 0, hold: 0 };
    records.set(r.exercise_name, { reps: Math.max(cur.reps, r.reps ?? 0), hold: Math.max(cur.hold, r.hold_seconds ?? 0) });
  });
  const totalTime = logs.reduce((a, l) => a + l.duration_seconds, 0);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Private to you" title="Progress" />
      {!quiet && <LevelCard logs={logs} />}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Workouts" value={logs.length} sub="completed" />
        <Stat label="Week streak" value={weekStreak(logs)} sub="consecutive weeks" />
        <Stat label="Time trained" value={`${Math.round(totalTime / 60)}`} sub="minutes" />
        <Stat label="Sets" value={setRows.length} sub="logged" />
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        <Card className="md:col-span-3">
          <h3 className="font-semibold">Weekly consistency</h3>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeks}><XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} /><YAxis allowDecimals={false} width={24} tickLine={false} axisLine={false} fontSize={11} /><Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)" }} /><Bar dataKey="workouts" fill="var(--accent)" radius={[6, 6, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="md:col-span-2">
          <h3 className="font-semibold">Plan completion</h3>
          {s.program ? (
            <>
              <p className="mt-4 font-display text-4xl font-semibold tabular">{s.total ? Math.round((s.done / s.total) * 100) : 0}%</p>
              <p className="text-sm text-muted-foreground">{s.program.name} · {s.done}/{s.total} sessions</p>
              <ProgressBar className="mt-4" value={s.total ? (s.done / s.total) * 100 : 0} />
            </>
          ) : <p className="mt-3 text-sm text-muted-foreground">No active plan.</p>}
          <p className="mt-6 text-xs text-muted-foreground">Challenges completed: <span className="font-semibold text-foreground">{chDone}</span></p>
        </Card>
      </div>

      {!quiet && <Card>
        <h3 className="font-semibold">Achievements</h3>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
          {ach.map((a) => (
            <div key={a.id} className={cn("flex items-center gap-3 rounded-xl border p-3", !a.earned && "opacity-50")}>
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", a.earned ? "bg-accent text-accent-foreground" : "bg-muted")}>{a.earned ? <Award className="size-5" /> : <Lock className="size-4" />}</span>
              <span className="min-w-0"><span className="block text-sm font-semibold">{a.title}</span><span className="block text-xs text-muted-foreground">{a.description}</span></span>
            </div>
          ))}
        </div>
      </Card>}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h3 className="font-semibold">Personal bests</h3>
          <ul className="mt-3 divide-y">
            {records.size === 0 && <li className="py-3 text-sm text-muted-foreground">Complete workouts to set personal bests.</li>}
            {[...records.entries()].map(([n, r]) => (
              <li key={n} className="flex justify-between py-2.5 text-sm"><span>{n}</span><span className="font-semibold tabular">{r.hold ? `${r.hold}s hold` : `${r.reps} reps`}</span></li>
            ))}
          </ul>
        </Card>
        <Card>
          <h3 className="font-semibold">History</h3>
          <ul className="mt-3 divide-y">
            {logs.length === 0 && <li className="py-3 text-sm text-muted-foreground">No workouts logged yet.</li>}
            {logs.slice(0, 12).map((l) => (
              <li key={l.id} className="flex items-center justify-between py-2.5">
                <span><span className="block text-sm font-medium">{l.session_name}</span><span className="text-xs text-muted-foreground">{new Date(l.completed_at).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span></span>
                <span className="text-right text-xs text-muted-foreground tabular">{formatClock(l.duration_seconds)}<br />{l.sets_completed}/{l.sets_total} sets</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
