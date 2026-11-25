import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Coffee, Play, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useInvalidate, useMe, useRestDays } from "@/lib/data";
import { usePlanState } from "@/lib/plan-state";
import { addDays, fromISODate, startOfWeek, toISODate, todayISO } from "@/lib/dates";
import { planDates } from "@/lib/schedule";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, Empty, Loading, PageHeader, Pill } from "@/components/finesse/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({ meta: [{ title: "Calendar — FINESSE" }, { name: "description", content: "Schedule, move and review your sessions." }, { property: "og:title", content: "Calendar — FINESSE" }, { property: "og:description", content: "Schedule, move and review your sessions." }] }),
  component: CalendarPage,
});

function CalendarPage() {
  const s = usePlanState();
  const me = useMe();
  const restQ = useRestDays();
  const invalidate = useInvalidate();
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [sel, setSel] = useState(todayISO());
  if (s.loading || restQ.isLoading) return <Loading />;

  const rest = new Set(restQ.data ?? []);
  const byDate = new Map<string, typeof s.items>();
  s.items.forEach((i) => { if (i.scheduled_date) byDate.set(i.scheduled_date, [...(byDate.get(i.scheduled_date) ?? []), i]); });
  const gridStart = startOfWeek(month);
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const today = todayISO();
  const selItems = byDate.get(sel) ?? [];
  const uid = me.data?.user.id;

  async function move(id: string, date: string | null) {
    const { error } = await supabase.from("scheduled_sessions").update({ scheduled_date: date }).eq("id", id);
    if (error) return toast.error(error.message);
    await invalidate("schedule");
    toast.success(date ? "Workout moved" : "Workout unscheduled");
  }
  async function toggleRest() {
    if (!uid) return;
    const r = rest.has(sel)
      ? await supabase.from("rest_days").delete().eq("user_id", uid).eq("day", sel)
      : await supabase.from("rest_days").insert({ user_id: uid, day: sel });
    if (r.error) return toast.error(r.error.message);
    await invalidate("rest-days");
  }
  async function replan() {
    const remaining = s.items.filter((i) => i.status !== "completed");
    const dates = planDates(remaining.length, new Date(), me.data?.profile?.workout_days ?? [1, 3, 5], rest);
    for (let i = 0; i < remaining.length; i++) {
      await supabase.from("scheduled_sessions").update({ scheduled_date: dates[i] ?? null }).eq("id", remaining[i]!.id);
    }
    await invalidate("schedule");
    toast.success("Remaining sessions rescheduled from today");
  }

  return (
    <div>
      <PageHeader eyebrow={s.program?.name ?? "Schedule"} title="Calendar" action={s.program && <Button variant="outline" size="sm" onClick={replan}><RefreshCw />Re-plan</Button>}>
        Move sessions freely — your place in the plan never changes.
      </PageHeader>
      {!s.program && <div className="mb-6"><Empty title="No active plan" action={<Button asChild><Link to="/plans">Choose a plan</Link></Button>}>You can still mark rest days below.</Empty></div>}

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft /></Button>
              <Button variant="ghost" size="icon" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight /></Button>
            </div>
          </div>
          <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-muted-foreground">{["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <div key={i} className="pb-2">{d}</div>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const iso = toISODate(d);
              const items = byDate.get(iso) ?? [];
              const done = items.some((i) => i.status === "completed");
              const planned = items.some((i) => i.status === "scheduled");
              const isRest = rest.has(iso);
              return (
                <button key={iso} onClick={() => setSel(iso)} className={cn("relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition-colors", d.getMonth() !== month.getMonth() && "opacity-35", sel === iso ? "bg-primary text-primary-foreground" : "hover:bg-muted", iso === today && sel !== iso && "ring-1 ring-accent")}>
                  <span className="tabular font-medium">{d.getDate()}</span>
                  <span className="mt-1 flex h-1.5 gap-0.5">
                    {done && <span className="size-1.5 rounded-full bg-success" />}
                    {planned && <span className="size-1.5 rounded-full bg-accent" />}
                    {isRest && <span className="size-1.5 rounded-full bg-muted-foreground/50" />}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-success" />Completed</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-accent" />Scheduled</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-muted-foreground/50" />Rest day</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full border" />Unscheduled</span>
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card>
            <p className="eyebrow">{fromISODate(sel).toLocaleDateString(undefined, { weekday: "long" })}</p>
            <h3 className="mt-1 font-display text-lg font-semibold">{fromISODate(sel).toLocaleDateString(undefined, { month: "long", day: "numeric" })}</h3>
            <div className="mt-4 space-y-3">
              {selItems.length === 0 && <p className="text-sm text-muted-foreground">{rest.has(sel) ? "Rest day. Recovery is part of training." : "Nothing scheduled."}</p>}
              {selItems.map((i) => (
                <div key={i.id} className="rounded-xl border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div><p className="font-medium">{i.program_sessions?.name}</p><p className="text-xs text-muted-foreground">Week {i.program_sessions?.week}</p></div>
                    {i.status === "completed" ? <Pill tone="success">Done</Pill> : <Button size="sm" variant="accent" asChild><Link to="/play/$sessionId" params={{ sessionId: i.session_id }} search={{ scheduled: i.id }}><Play />Start</Link></Button>}
                  </div>
                  {i.status !== "completed" && (
                    <div className="mt-3 flex items-center gap-2">
                      <Input type="date" defaultValue={i.scheduled_date ?? ""} onChange={(e) => e.target.value && move(i.id, e.target.value)} className="h-9 rounded-lg" aria-label="Move to date" />
                      <Button size="sm" variant="ghost" onClick={() => move(i.id, null)}>Unschedule</Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <Button variant="outline" size="sm" className="mt-4" onClick={toggleRest}><Coffee />{rest.has(sel) ? "Remove rest day" : "Mark as rest day"}</Button>
          </Card>

          {s.unscheduled.length > 0 && (
            <Card>
              <h3 className="font-semibold">Unscheduled</h3>
              <p className="text-xs text-muted-foreground">Tap to place on {fromISODate(sel).toLocaleDateString(undefined, { month: "short", day: "numeric" })}.</p>
              <div className="mt-3 space-y-2">
                {s.unscheduled.map((i) => (
                  <button key={i.id} onClick={() => move(i.id, sel)} className="flex w-full items-center justify-between rounded-xl border p-3 text-left hover:bg-muted">
                    <span className="text-sm font-medium">{i.program_sessions?.name}</span><span className="text-xs text-muted-foreground">Week {i.program_sessions?.week}</span>
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
