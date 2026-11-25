import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Clock, Play } from "lucide-react";
import { useSession } from "@/lib/data";
import { usePlanState } from "@/lib/plan-state";
import { Button } from "@/components/ui/button";
import { Empty, Loading, Pill } from "@/components/finesse/ui";
import { targetLabel } from "@/components/finesse/format";

export const Route = createFileRoute("/_authenticated/workouts_/$sessionId")({
  head: () => ({ meta: [{ title: "Workout — FINESSE" }, { name: "description", content: "Workout overview." }, { property: "og:title", content: "Workout — FINESSE" }, { property: "og:description", content: "Workout overview." }] }),
  component: Overview,
});

function Overview() {
  const { sessionId } = Route.useParams();
  const q = useSession(sessionId);
  const s = usePlanState();
  if (q.isLoading) return <Loading />;
  const w = q.data;
  if (!w) return <Empty title="Workout not found" />;
  const sched = s.items.find((i) => i.session_id === sessionId);
  const equipment = [...new Set(w.session_exercises.map((e) => e.exercises?.equipment).filter((x) => x && x !== "None"))];
  return (
    <div className="animate-rise">
      <Link to="/workouts" className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Workouts</Link>
      <p className="eyebrow">{w.programs?.name} · Week {w.week}</p>
      <h1 className="mt-1.5 text-3xl font-semibold">{w.name}</h1>
      {w.description && <p className="mt-2 text-muted-foreground">{w.description}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Pill><Clock className="mr-1 size-3" />{w.est_minutes} min</Pill>
        <Pill>{w.session_exercises.length} exercises</Pill>
        <Pill>{equipment.length ? equipment.join(", ") : "No equipment"}</Pill>
        {sched?.status === "completed" && <Pill tone="success">Completed</Pill>}
      </div>
      <Button variant="accent" size="lg" className="mt-6 w-full md:w-auto" asChild disabled={w.session_exercises.length === 0}>
        <Link to="/play/$sessionId" params={{ sessionId }} search={{ scheduled: sched?.id }}><Play className="fill-current" />Start workout</Link>
      </Button>
      <ol className="mt-8 space-y-3">
        {w.session_exercises.map((se, i) => (
          <li key={se.id} className="card-surface p-4">
            <div className="flex items-start gap-4">
              <span className="font-display text-sm font-semibold text-muted-foreground tabular">{String(i + 1).padStart(2, "0")}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link to="/library/$exerciseId" params={{ exerciseId: se.exercise_id }} className="font-semibold hover:underline">{se.exercises?.name}</Link>
                  <span className="text-sm font-semibold tabular">{targetLabel(se)}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Rest {se.rest_seconds}s · {se.exercises?.equipment}</p>
                {se.notes && <p className="mt-2 text-sm">{se.notes}</p>}
                {se.exercises?.easier_variation && <p className="mt-2 text-xs text-muted-foreground">Easier: {se.exercises.easier_variation}</p>}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
