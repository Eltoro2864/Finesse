import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ChevronRight, Timer } from "lucide-react";
import { usePlanState } from "@/lib/plan-state";
import { Button } from "@/components/ui/button";
import { Empty, Loading, PageHeader, Pill } from "@/components/finesse/ui";
import { fromISODate } from "@/lib/dates";

export const Route = createFileRoute("/_authenticated/workouts")({
  head: () => ({ meta: [{ title: "Workouts — FINESSE" }, { name: "description", content: "Every session in your current plan." }, { property: "og:title", content: "Workouts — FINESSE" }, { property: "og:description", content: "Every session in your current plan." }] }),
  component: Workouts,
});

function Workouts() {
  const s = usePlanState();
  if (s.loading) return <Loading />;
  const weeks = new Map<number, typeof s.items>();
  s.items.forEach((i) => {
    const w = i.program_sessions?.week ?? 1;
    weeks.set(w, [...(weeks.get(w) ?? []), i]);
  });
  return (
    <div>
      <PageHeader eyebrow={s.program?.name ?? "Workouts"} title="Workouts" action={<Button variant="outline" asChild><Link to="/timer"><Timer />Timer</Link></Button>}>
        {s.program ? `${s.done} of ${s.total} sessions complete` : undefined}
      </PageHeader>
      {!s.program ? (
        <Empty title="No active plan" action={<Button asChild><Link to="/plans">Choose a plan</Link></Button>}>Activate a plan to see its workouts here.</Empty>
      ) : (
        <div className="space-y-8">
          {[...weeks.entries()].map(([w, list]) => (
            <section key={w}>
              <h2 className="eyebrow mb-3">Week {w}</h2>
              <div className="space-y-2">
                {list.map((i) => (
                  <Link key={i.id} to="/workouts/$sessionId" params={{ sessionId: i.session_id }} className="card-surface flex items-center gap-4 p-4 transition-shadow hover:shadow-lift">
                    <span className={i.status === "completed" ? "flex size-9 items-center justify-center rounded-full bg-success text-success-foreground" : "flex size-9 items-center justify-center rounded-full bg-muted font-display text-sm font-semibold"}>
                      {i.status === "completed" ? <Check className="size-4" /> : i.program_sessions?.position}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{i.program_sessions?.name}</p>
                      <p className="text-xs text-muted-foreground">{i.program_sessions?.est_minutes} min · {i.scheduled_date ? fromISODate(i.scheduled_date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) : "Unscheduled"}</p>
                    </div>
                    {s.next?.id === i.id && <Pill tone="accent">Up next</Pill>}
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
