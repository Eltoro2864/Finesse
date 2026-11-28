import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Check, ChevronLeft, ChevronRight, Minus, Pause, Play, Plus, SkipForward, X, Trophy, List, Focus, RotateCcw, Dumbbell } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { finishWorkout } from "@/lib/workout.functions";
import { holdResult, newPlayerState, playerStateSchema, type PlayerState, type SetEntry } from "@/lib/workout-state";
import { useEnrollment, useInvalidate, useMe, useSchedule, useSession } from "@/lib/data";
import { formatClock } from "@/lib/timer";
import { Button } from "@/components/ui/button";
import { TimerDial } from "@/components/finesse/TimerDial";
import { usePersistentTimer } from "@/components/finesse/useTimer";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/play/$sessionId")({
  validateSearch: (s: Record<string, unknown>): { scheduled?: string } => ({ scheduled: typeof s["scheduled"] === "string" ? s["scheduled"] : undefined }),
  head: () => ({ meta: [{ title: "Workout in progress — FINESSE" }, { name: "description", content: "Guided workout player." }, { property: "og:title", content: "Workout — FINESSE" }, { property: "og:description", content: "Guided workout player." }] }),
  component: Player,
});

function Player() {
  const { sessionId } = Route.useParams();
  const { scheduled } = Route.useSearch();
  const q = useSession(sessionId);
  const me = useMe();
  const enr = useEnrollment();
  const sched = useSchedule(enr.data?.id);
  const navigate = useNavigate();
  const invalidate = useInvalidate();
  const saveWorkout = useServerFn(finishWorkout);
  const key = `finesse-player-${me.data?.user.id ?? "loading"}-${sessionId}`;
  const [st, setSt] = useState<PlayerState>(newPlayerState);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [view, setView] = useState<"focus" | "list">("focus");
  const finishing = useRef(false);
  const holdWasRunning = useRef(false);
  const previousExercise = useRef<string | null>(null);
  useEffect(() => {
    if (!me.data?.user.id) return;
    let restored = newPlayerState();
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? playerStateSchema.safeParse(JSON.parse(raw)) : null;
      if (parsed?.success) restored = parsed.data;
    } catch { /* Start fresh when device storage is unavailable. */ }
    setSt(restored); setLoadedKey(key);
  }, [key, me.data?.user.id]);
  useEffect(() => {
    if (loadedKey !== key || finishing.current) return;
    try { localStorage.setItem(key, JSON.stringify(st)); } catch { /* storage unavailable */ }
  }, [key, loadedKey, st]);

  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, []);

  const exs = q.data?.session_exercises ?? [];
  const cur = exs[Math.min(st.exIdx, Math.max(0, exs.length - 1))];
  const doneSets = cur ? st.done[cur.id]?.length ?? 0 : 0;
  const allSets = exs.reduce((a, e) => a + e.sets, 0);
  const completedSets = Object.values(st.done).reduce((a, l) => a + l.length, 0);
  const elapsed = Math.floor(((st.pausedAt ?? now) - st.startedAt - st.pausedMs) / 1000);
  const paused = st.pausedAt !== null;

  const rest = usePersistentTimer(`${key}-rest`, cur?.rest_seconds ?? 60, () => setSt((s) => ({ ...s, phase: "work" })));
  const hold = usePersistentTimer(`${key}-hold`, cur?.hold_seconds ?? 30);
  const [reps, setReps] = useState<number>(cur?.reps ?? 10);
  const [confirmExit, setConfirmExit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [finished, setFinished] = useState<null | { sets: number; secs: number }>(null);

  useEffect(() => {
    if (!cur) return;
    setReps(cur.reps ?? 10);
    const signature = `${cur.id}-${doneSets}`;
    if (previousExercise.current !== null && previousExercise.current !== signature) hold.set(cur.hold_seconds ?? 30);
    else if (!hold.running && hold.duration !== (cur.hold_seconds ?? 30)) hold.set(cur.hold_seconds ?? 30);
    previousExercise.current = signature;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur?.id, doneSets]);

  const isLastSet = cur ? doneSets + 1 >= cur.sets : false;
  const exerciseComplete = cur ? doneSets >= cur.sets : false;

  function completeSet() {
    if (!cur || paused || exerciseComplete || st.phase === "rest") return;
    const actualHold = cur.hold_seconds ? holdResult(cur.hold_seconds, hold.remaining) : null;
    if (actualHold === 0) return toast.error("Start the hold timer before completing this set.");
    const entry: SetEntry = cur.hold_seconds ? { reps: null, hold: actualHold } : { reps, hold: null };
    hold.reset();
    const nextDone = { ...st.done, [cur.id]: [...(st.done[cur.id] ?? []), entry] };
    if (isLastSet) {
      const nextIdx = st.exIdx + 1 < exs.length ? st.exIdx + 1 : st.exIdx;
      setSt({ ...st, done: nextDone, exIdx: nextIdx, phase: st.exIdx + 1 < exs.length ? "rest" : "work" });
      if (st.exIdx + 1 < exs.length) rest.set(cur.rest_seconds, true);
    } else {
      setSt({ ...st, done: nextDone, phase: "rest" });
      rest.set(cur.rest_seconds, true);
    }
  }
  function go(delta: number, skip = false) {
    if (paused) return;
    const idx = Math.max(0, Math.min(exs.length - 1, st.exIdx + delta));
    rest.reset(); hold.reset();
    setSt((s) => ({ ...s, exIdx: idx, phase: "work", skipped: skip && cur && !s.skipped.includes(cur.id) ? [...s.skipped, cur.id] : s.skipped }));
  }
  function togglePause() {
    if (paused) {
      setSt((s) => ({ ...s, pausedMs: s.pausedMs + (Date.now() - (s.pausedAt ?? Date.now())), pausedAt: null }));
      if (st.phase === "rest" && rest.remaining > 0) rest.start();
      if (holdWasRunning.current && hold.remaining > 0) hold.start();
    } else {
      holdWasRunning.current = hold.running;
      rest.pause(); hold.pause();
      setSt((s) => ({ ...s, pausedAt: Date.now() }));
    }
  }
  function clearLocal() {
    [key, `${key}-rest`, `${key}-hold`].forEach((k) => localStorage.removeItem(k));
  }

  async function finish() {
    if (finishing.current || completedSets === 0 || !q.data) return;
    finishing.current = true;
    setSaving(true);
    try {
      const target = scheduled ?? sched.data?.find((i) => i.session_id === sessionId && i.status !== "completed")?.id ?? null;
      await saveWorkout({ data: {
        id: st.logId, sessionId, scheduledId: target,
        startedAt: new Date(st.startedAt).toISOString(), durationSeconds: Math.max(0, elapsed),
        sets: exs.flatMap((e) => (st.done[e.id] ?? []).map((d, i) => ({
          session_exercise_id: e.id, set_number: i + 1, reps: d.reps, hold_seconds: d.hold,
        }))),
      } });
      rest.pause(); hold.pause(); clearLocal();
      setFinished({ sets: completedSets, secs: elapsed });
      await invalidate("logs", "set-logs", "schedule", "challenges");
    } catch (e) {
      finishing.current = false;
      toast.error(e instanceof Error ? e.message : "Could not save workout. Your draft is kept; try again.");
    } finally { setSaving(false); }
  }

  const pct = allSets ? (completedSets / allSets) * 100 : 0;
  const allDone = useMemo(() => exs.length > 0 && exs.every((e) => (st.done[e.id]?.length ?? 0) >= e.sets), [exs, st.done]);

  if (q.isLoading || me.isLoading || loadedKey !== key) return <div className="min-h-screen bg-ink" />;
  if (!q.data || !cur) return <div className="flex min-h-screen items-center justify-center bg-ink text-ink-foreground"><Link to="/workouts">This workout has no exercises yet. Go back</Link></div>;

  if (finished) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ink px-6 text-center text-ink-foreground">
        <span className="flex size-16 items-center justify-center rounded-full bg-accent animate-rise"><Trophy className="size-7 text-accent-foreground" /></span>
        <h1 className="mt-6 text-3xl font-semibold">Workout complete</h1>
        <p className="mt-2 text-ink-muted">{q.data.name} · {finished.sets} sets · {formatClock(finished.secs)}</p>
        <p className="mt-1 text-sm text-ink-muted">Saved to your private history.</p>
        <div className="mt-8 flex gap-3"><Button variant="accent" size="lg" onClick={() => navigate({ to: "/home" })}>Done</Button><Button variant="ink-ghost" size="lg" onClick={() => navigate({ to: "/progress" })}>See progress</Button></div>
      </div>
    );
  }

  const ex = cur.exercises;
  return (
    <div className="flex min-h-screen flex-col bg-ink text-ink-foreground">
      <header className="mx-auto flex w-full max-w-2xl items-center gap-4 px-5 pt-5">
        <Button variant="ink-ghost" size="icon" onClick={() => setConfirmExit(true)} aria-label="Exit" title="Exit workout"><X className="size-5" /></Button>
        <div className="flex-1">
          <div className="h-1 overflow-hidden rounded-full bg-ink-foreground/10"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} /></div>
          <p className="mt-1.5 text-center text-[11px] text-ink-muted">Exercise {st.exIdx + 1} of {exs.length} · {completedSets}/{allSets} sets</p>
        </div>
        <span className="w-14 text-right font-display text-sm tabular text-ink-muted">{formatClock(elapsed)}</span>
      </header>

      <div className="mx-auto mt-5 flex w-full max-w-2xl justify-center gap-2 px-5" role="group" aria-label="Workout view">
        <Button variant={view === "focus" ? "ink" : "ink-ghost"} size="sm" aria-pressed={view === "focus"} onClick={() => setView("focus")}><Focus />Focus</Button>
        <Button variant={view === "list" ? "ink" : "ink-ghost"} size="sm" aria-pressed={view === "list"} onClick={() => setView("list")}><List />Workout list</Button>
      </div>
      {view === "list" && <ol className="mx-auto mt-4 w-full max-w-2xl space-y-1 px-5">{exs.map((e, i) => {
        const count = st.done[e.id]?.length ?? 0;
        return <li key={e.id}><Button variant={i === st.exIdx ? "ink" : "ink-ghost"} className="h-auto min-h-12 w-full justify-start rounded-lg py-3 text-left whitespace-normal" disabled={paused} onClick={() => { go(i - st.exIdx); setView("focus"); }}>
          {count >= e.sets ? <Check /> : <Dumbbell />}<span className="min-w-0 flex-1">{e.exercises?.name}</span><span className="shrink-0 text-xs tabular">{count}/{e.sets}</span>
        </Button></li>;
      })}</ol>}
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 py-6">
        {st.phase === "rest" && !paused ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center animate-rise">
            <p className="eyebrow text-ink-muted">Rest</p>
            <div className="mt-6"><TimerDial remaining={rest.remaining} duration={rest.duration} inverted label={`Next: ${cur.exercises?.name}`} /></div>
            <div className="mt-8 flex gap-3">
              <Button variant="ink-ghost" onClick={() => rest.set(rest.remaining + 15, true)}>+15s</Button>
              <Button variant="ink" onClick={() => { rest.reset(); setSt((s) => ({ ...s, phase: "work" })); }}>Skip rest</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col animate-rise" key={cur.id}>
            <p className="eyebrow text-ink-muted">{exerciseComplete ? "Exercise complete" : `Set ${Math.min(doneSets + 1, cur.sets)} of ${cur.sets}`}</p>
            <h1 className="mt-2 text-3xl font-semibold md:text-4xl">{ex?.name}</h1>
            <p className="mt-2 flex items-center gap-2 text-sm text-ink-muted"><Dumbbell className="size-4" />{ex?.equipment} · {cur.rest_seconds}s rest</p>
            <div className="mt-3 flex gap-1.5">
              {Array.from({ length: cur.sets }).map((_, i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < doneSets ? "bg-accent" : "bg-ink-foreground/15")} />)}
            </div>

            <div className="flex flex-1 flex-col items-center justify-center py-8">
              {cur.hold_seconds ? (
                <>
                  <TimerDial remaining={hold.remaining} duration={hold.duration} inverted label="Hold" />
                  <div className="mt-5 flex gap-2">
                    <Button variant="ink" disabled={paused || exerciseComplete} onClick={hold.running ? hold.pause : hold.start}>{hold.running ? <><Pause />Pause hold</> : <><Play />Start hold</>}</Button>
                    <Button variant="ink-ghost" size="icon" disabled={paused || exerciseComplete} onClick={hold.reset} aria-label="Reset hold" title="Reset hold"><RotateCcw /></Button>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-6">
                  <Button variant="ink-ghost" size="icon" disabled={paused || exerciseComplete} aria-label="Fewer reps" onClick={() => setReps((r) => Math.max(0, r - 1))} className="size-12"><Minus /></Button>
                  <div className="text-center"><p className="font-display text-8xl font-semibold tabular">{reps}</p><p className="eyebrow text-ink-muted">reps · target {cur.reps}</p></div>
                  <Button variant="ink-ghost" size="icon" disabled={paused || exerciseComplete} aria-label="More reps" onClick={() => setReps((r) => r + 1)} className="size-12"><Plus /></Button>
                </div>
              )}
            </div>

            <details className="rounded-2xl bg-ink-foreground/5 p-4 text-sm">
              <summary className="cursor-pointer font-semibold">How to perform</summary>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-ink-muted">{ex?.instructions.map((s, i) => <li key={i}>{s}</li>)}</ol>
              {cur.notes && <p className="mt-3">{cur.notes}</p>}
              {ex?.easier_variation && <p className="mt-3 text-ink-muted"><span className="font-semibold text-ink-foreground">Easier: </span>{ex.easier_variation}</p>}
              {ex?.safety_notes && <p className="mt-2 text-ink-muted"><span className="font-semibold text-ink-foreground">Safety: </span>{ex.safety_notes}</p>}
            </details>
          </div>
        )}
      </main>

      <footer className="safe-bottom mx-auto w-full max-w-2xl px-5 pb-6">
        <div className="flex items-center gap-3">
          <Button variant="ink-ghost" size="icon" className="size-14" disabled={paused || st.exIdx === 0} onClick={() => go(-1)} aria-label="Previous exercise"><ChevronLeft className="size-6" /></Button>
          {allDone || (exerciseComplete && st.exIdx === exs.length - 1) ? (
            <Button variant="accent" size="lg" className="h-14 flex-1" disabled={saving} onClick={finish}><Check />{saving ? "Saving…" : "Finish workout"}</Button>
          ) : exerciseComplete ? (
            <Button variant="accent" size="lg" className="h-14 flex-1" disabled={paused} onClick={() => go(1)}>Next exercise<ChevronRight /></Button>
          ) : (
            <Button variant="accent" size="lg" className="h-14 flex-1" disabled={paused || st.phase === "rest"} onClick={completeSet}><Check />Complete set</Button>
          )}
          <Button variant="ink-ghost" size="icon" className="size-14" onClick={togglePause} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="size-6" /> : <Pause className="size-6" />}</Button>
        </div>
        <div className="mt-3 flex justify-between text-xs text-ink-muted">
          <Button size="sm" variant="ink-ghost" disabled={paused || st.exIdx >= exs.length - 1} onClick={() => go(1, true)}><SkipForward />Skip exercise</Button>
          {completedSets > 0 && !allDone && <Button size="sm" variant="ink-ghost" disabled={saving} onClick={finish}>Finish early</Button>}
        </div>
        {paused && <p className="mt-3 text-center text-sm font-semibold text-accent">Paused — tap play to resume</p>}
      </footer>

      <AlertDialog open={confirmExit} onOpenChange={setConfirmExit}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave this workout?</AlertDialogTitle>
            <AlertDialogDescription>Your place is kept on this device, so you can come back and continue. Discarding clears it. Nothing is logged until you finish.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { finishing.current = true; clearLocal(); navigate({ to: "/home" }); }}>Discard</AlertDialogCancel>
            <AlertDialogAction onClick={() => { rest.pause(); hold.pause(); setSt((s) => ({ ...s, pausedAt: s.pausedAt ?? Date.now() })); navigate({ to: "/home" }); }}>Keep & leave</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
