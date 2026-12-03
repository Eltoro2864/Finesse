import { LevelCard } from "@/components/finesse/LevelCard";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Award, Clock, Coffee, LibraryBig, Play } from "lucide-react";
import { useMe } from "@/lib/data";
import { usePlanState } from "@/lib/plan-state";
import { computeAchievements, weekStreak } from "@/lib/achievements";
import { addDays, fromISODate, startOfWeek, toISODate, todayISO } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, Empty, Loading, ProgressBar, Stat } from "@/components/finesse/ui";

export const Route = createFileRoute("/_authenticated/home")({
  head: () => ({ meta: [{ title: "Home — FINESSE" }, { name: "description", content: "Your training at a glance." }, { property: "og:title", content: "Home — FINESSE" }, { property: "og:description", content: "Your training at a glance." }] }),
  component: HomePage,
});

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
const fmt = (iso: string) => fromISODate(iso).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

function HomePage() {
  const me = useMe();
  const s = usePlanState();
  const name = me.data?.profile?.display_name?.split(" ")[0] ?? "";
  if (s.loading) return <Loading />;

  const today = s.todays.find((t) => t.status === "scheduled") ?? null;
  const featured = today ?? s.next;
  const weekDone = s.thisWeek.filter((t) => t.status === "completed").length;
  const ach = computeAchievements({ logs: s.logs, programDone: s.done, programTotal: s.total, challengesCompleted: 0 }).filter((a) => a.earned);

  return (
    <div className="space-y-6">
      <div className="animate-rise">
        <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
        <h1 className="mt-1.5 text-2xl font-semibold md:text-3xl">{greeting()}{name && `, ${name}`}.</h1>
      </div>

      {!s.program ? (
        <Empty title="Choose a plan to begin" action={<Button asChild><Link to="/plans">Browse plans <ArrowRight /></Link></Button>}>
          Pick a published plan or build your own. FINESSE will lay it out on the days that suit you.
        </Empty>
      ) : (
        <div className="relative overflow-hidden rounded-3xl bg-ink p-6 text-ink-foreground shadow-lift md:p-8 animate-rise">
          <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-accent/20 blur-3xl" />
          <p className="eyebrow text-ink-muted">{today ? "Today's workout" : s.todays.some((t) => t.status === "completed") ? "Done for today · Up next" : "Rest day · Up next"}</p>
          {featured ? (
            <>
              <h2 className="mt-3 text-3xl font-semibold md:text-4xl">{featured.program_sessions?.name}</h2>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-ink-muted">
                <span>Week {featured.program_sessions?.week}</span>
                <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" />{featured.program_sessions?.est_minutes} min</span>
                {featured.scheduled_date && !today && <span>{fmt(featured.scheduled_date)}</span>}
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button variant="accent" size="lg" asChild>
                  <Link to="/play/$sessionId" params={{ sessionId: featured.session_id }} search={{ scheduled: featured.id }}><Play className="fill-current" />START WORKOUT</Link>
                </Button>
                <Button variant="ink-ghost" size="lg" asChild>
                  <Link to="/workouts/$sessionId" params={{ sessionId: featured.session_id }}>Preview</Link>
                </Button>
              </div>
              {!today && (
                <p className="mt-5 inline-flex items-center gap-2 text-xs text-ink-muted"><Coffee className="size-3.5" />Nothing scheduled today — recover, or train early if you feel good.</p>
              )}
            </>
          ) : (
            <h2 className="mt-3 text-3xl font-semibold">Plan complete. Outstanding work.</h2>
          )}
        </div>
      )}

      {s.program && <WeekStrip items={s.thisWeek} />}
      {!me.data?.profile?.quiet_mode && <LevelCard logs={s.logs} />}

      {s.program && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Current plan" value={<span className="text-base">{s.program.name}</span>} sub={`Week ${s.currentWeek} of ${s.program.weeks}`} />
          <Stat label="This week" value={`${weekDone}/${s.thisWeek.length || 0}`} sub="sessions complete" />
          <Stat label="Plan progress" value={`${s.total ? Math.round((s.done / s.total) * 100) : 0}%`} sub={`${s.done} of ${s.total} sessions`} />
          <Stat label="Week streak" value={weekStreak(s.logs)} sub="consecutive weeks" />
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-5">
        <Card className="md:col-span-3">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Upcoming</h3><Link to="/calendar" className="text-xs font-semibold text-muted-foreground hover:text-foreground">Calendar</Link></div>
          {s.program && <ProgressBar className="mt-4" value={s.thisWeek.length ? (weekDone / s.thisWeek.length) * 100 : 0} />}
          <ul className="mt-4 divide-y">
            {s.upcoming.length === 0 && <li className="py-3 text-sm text-muted-foreground">No upcoming sessions scheduled.</li>}
            {s.upcoming.map((u) => (
              <li key={u.id} className="flex items-center justify-between py-3">
                <div><p className="text-sm font-medium">{u.program_sessions?.name}</p><p className="text-xs text-muted-foreground">Week {u.program_sessions?.week}</p></div>
                <span className="text-xs font-semibold text-muted-foreground">{fmt(u.scheduled_date!)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <div className="space-y-4 md:col-span-2">
          {!me.data?.profile?.quiet_mode && <Card>
            <div className="flex items-center justify-between"><h3 className="font-semibold">Recent achievements</h3><Link to="/progress" className="text-xs font-semibold text-muted-foreground hover:text-foreground">All</Link></div>
            {ach.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Complete your first workout to earn a badge.</p> : (
              <ul className="mt-3 space-y-2">{ach.slice(-3).reverse().map((a) => (
                <li key={a.id} className="flex items-center gap-3"><span className="flex size-8 items-center justify-center rounded-full bg-accent/12"><Award className="size-4 text-accent" /></span><span className="text-sm font-medium">{a.title}</span></li>
              ))}</ul>
            )}
          </Card>}
          <Link to="/library" className="card-surface flex items-center justify-between p-5 transition-shadow hover:shadow-lift">
            <span className="flex items-center gap-3"><LibraryBig className="size-5 text-accent" /><span><span className="block font-semibold">Exercise library</span><span className="text-xs text-muted-foreground">Technique, variations, safety</span></span></span>
            <ArrowRight className="size-4 text-muted-foreground" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function WeekStrip({ items }: { items: { scheduled_date: string | null; status: string }[] }) {
  const start = startOfWeek(new Date());
  const today = todayISO();
  return (
    <div className="card-surface grid grid-cols-7 gap-1 p-3 animate-rise" aria-label="This week">
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(start, i);
        const iso = toISODate(d);
        const day = items.filter((t) => t.scheduled_date === iso);
        const done = day.some((t) => t.status === "completed");
        const planned = day.length > 0;
        return (
          <div key={iso} className={cn("flex flex-col items-center gap-1.5 rounded-xl py-2", iso === today && "bg-muted")}>
            <span className="text-[10.5px] font-semibold uppercase text-muted-foreground">{d.toLocaleDateString(undefined, { weekday: "narrow" })}</span>
            <span className="text-sm font-semibold tabular">{d.getDate()}</span>
            <span className={cn("size-1.5 rounded-full", done ? "bg-success" : planned ? "bg-accent" : "bg-border")} />
          </div>
        );
      })}
    </div>
  );
}
