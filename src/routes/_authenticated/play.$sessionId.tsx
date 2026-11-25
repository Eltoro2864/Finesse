import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, ChevronLeft, ChevronRight, Minus, Pause, Play, Plus, SkipForward, X, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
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

type SetEntry = { reps: number | null; hold: number | null };
type PlayerState = {
  startedAt: number;
  exIdx: number;
  done: Record<string, SetEntry[]>;
  skipped: string[];
  phase: "work" | "rest";
  pausedAt: number | null;
  pausedMs: number;
};

function Player() {
  const { sessionId } = Route.useParams();
  const { scheduled } = Route.useSearch();
  const q = useSession(sessionId);
  const me = useMe();
  const enr = useEnrollment();
  const sched = useSchedule(enr.data?.id);
  const navigate = useNavigate();
  const invalidate = useInvalidate();
  const key = `finesse-player-${sessionId}`;

  const [st, setSt] = useState<PlayerState>(() => {
    try { const raw = localStorage.getItem(key); if (raw) return JSON.parse(raw); } catch { /* */ }
    return { startedAt: Date.now(), exIdx: 0, done: {}, skipped: [], phase: "work", pausedAt: null, pausedMs: 0 };
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(st)); }, [key, st]);

  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, []);

  const exs = q.data?.session_exercises ?? [];
  const cur = exs[st.exIdx];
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
    if (!hold.running) hold.set(cur.hold_seconds ?? 30);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur?.id, doneSets]);

  const isLastSet = cur ? doneSets + 1 >= cur.sets : false;
  const exerciseComplete = cur ? doneSets >= cur.sets : false;

  function completeSet() {
    if (!cur || paused) return;
    const entry: SetEntry = cur.hold_seconds ? { reps: null, hold: cur.hold_seconds - hold.remaining || cur.hold_seconds } : { reps, hold: null };
    if (cur.hold_seconds && hold.remaining > 0 && hold.remaining < cur.hold_seconds) entry.hold = cur.hold_seconds - hold.remaining;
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
    const idx = Math.max(0, Math.min(exs.length - 1, st.exIdx + delta));
    rest.reset(); hold.reset();
    setSt((s) => ({ ...s, exIdx: idx, phase: "work", skipped: skip && cur && !s.skipped.includes(cur.id) ? [...s.skipped, cur.id] : s.skipped }));
  }
  function togglePause() {
    if (paused) {
      setSt((s) => ({ ...s, pausedMs: s.pausedMs + (Date.now() - (s.pausedAt ?? Date.now())), pausedAt: null }));
      if (st.phase === "rest" && rest.remaining > 0) rest.start();
    } else {
      rest.pause(); hold.pause();
      setSt((s) => ({ ...s, pausedAt: Date.now() }));
    }
  }
  function clearLocal() {
    [key, `${key}-rest`, `${key}-hold`].forEach((k) => localStorage.removeItem(k));
  }

  async function finish() {
    if (completedSets === 0) return toast.error("Complete at least one set to log this workout.");
    const uid = me.data?.user.id;
    if (!uid || !q.data) return;
    setSaving(true);
    try {
      const target = scheduled ?? sched.data?.find((i) => i.session_id === sessionId && i.status !== "completed")?.id ?? null;
      const skippedCount = exs.filter((e) => !(st.done[e.id]?.length)).length;
      const { data: log, error } = await supabase.from("workout_logs").insert({
        user_id: uid, session_id: sessionId, program_id: q.data.program_id, scheduled_session_id: target,
        session_name: q.data.name, started_at: new Date(st.startedAt).toISOString(), duration_seconds: elapsed,
        sets_completed: completedSets, sets_total: allSets, skipped_exercises: skippedCount,
      }).select().single();
      if (error) throw error;
      const rows = exs.flatMap((e) => (st.done[e.id] ?? []).map((d, i) => ({
        log_id: log.id, user_id: uid, exercise_id: e.exercise_id, exercise_name: e.exercises?.name ?? "Exercise", set_number: i + 1, reps: d.reps, hold_seconds: d.hold,
      })));
      if (rows.length) { const r = await supabase.from("set_logs").insert(rows); if (r.error) throw r.error; }
      if (target) await supabase.from("scheduled_sessions").update({ status: "completed" }).eq("id", target);
      clearLocal();
      await invalidate("logs", "set-logs", "schedule", "challenges");
      setFinished({ sets: completedSets, secs: elapsed });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save workout");
    } finally {
      setSaving(false);
    }
  }

  const pct = allSets ? (completedSets / allSets) * 100 : 0;
  const allDone = useMemo(() => exs.length > 0 && exs.every((e) => (st.done[e.id]?.length ?? 0) >= e.sets), [exs, st.done]);

  if (q.isLoading) return <div className="min-h-screen bg-ink" />;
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
        <button onClick={() => setConfirmExit(true)} aria-label="Exit" className="flex size-10 items-center justify-center rounded-full bg-ink-foreground/10"><X className="size-5" /></button>
        <div className="flex-1">
          <div className="h-1 overflow-hidden rounded-full bg-ink-foreground/10"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} /></div>
          <p className="mt-1.5 text-center text-[11px] text-ink-muted">Exercise {st.exIdx + 1} of {exs.length} · {completedSets}/{allSets} sets</p>
        </div>
        <span className="w-14 text-right font-display text-sm tabular text-ink-muted">{formatClock(elapsed)}</span>
      </header>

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
            <div className="mt-3 flex gap-1.5">
              {Array.from({ length: cur.sets }).map((_, i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < doneSets ? "bg-accent" : "bg-ink-foreground/15")} />)}
            </div>

            <div className="flex flex-1 flex-col items-center justify-center py-8">
              {cur.hold_seconds ? (
                <>
                  <TimerDial remaining={hold.remaining} duration={hold.duration} inverted label="Hold" />
                  <div className="mt-5 flex gap-2">
                    <Button variant="ink" disabled={paused || exerciseComplete} onClick={hold.running ? hold.pause : hold.start}>{hold.running ? <><Pause />Pause hold</> : <><Play />Start hold</>}</Button>
                    <Button variant="ink-ghost" onClick={hold.reset}>Reset</Button>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-6">
                  <button aria-label="Fewer reps" onClick={() => setReps((r) => Math.max(0, r - 1))} className="flex size-12 items-center justify-center rounded-full bg-ink-foreground/10"><Minus /></button>
                  <div className="text-center"><p className="font-display text-8xl font-semibold tabular">{reps}</p><p className="eyebrow text-ink-muted">reps · target {cur.reps}</p></div>
                  <button aria-label="More reps" onClick={() => setReps((r) => r + 1)} className="flex size-12 items-center justify-center rounded-full bg-ink-foreground/10"><Plus /></button>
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
          <Button variant="ink-ghost" size="icon" className="size-14" disabled={st.exIdx === 0} onClick={() => go(-1)} aria-label="Previous exercise"><ChevronLeft className="size-6" /></Button>
          {allDone || (exerciseComplete && st.exIdx === exs.length - 1) ? (
            <Button variant="accent" size="lg" className="h-14 flex-1" disabled={saving} onClick={finish}><Check />{saving ? "Saving…" : "Finish workout"}</Button>
          ) : exerciseComplete ? (
            <Button variant="accent" size="lg" className="h-14 flex-1" onClick={() => go(1)}>Next exercise<ChevronRight /></Button>
          ) : (
            <Button variant="accent" size="lg" className="h-14 flex-1" disabled={paused || st.phase === "rest"} onClick={completeSet}><Check />Complete set</Button>
          )}
          <Button variant="ink-ghost" size="icon" className="size-14" onClick={togglePause} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="size-6" /> : <Pause className="size-6" />}</Button>
        </div>
        <div className="mt-3 flex justify-between text-xs text-ink-muted">
          <button disabled={st.exIdx >= exs.length - 1} onClick={() => go(1, true)} className="inline-flex items-center gap-1 disabled:opacity-30"><SkipForward className="size-3.5" />Skip exercise</button>
          {completedSets > 0 && !allDone && <button onClick={finish} className="font-semibold text-ink-foreground">Finish early</button>}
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
            <AlertDialogCancel onClick={() => { clearLocal(); navigate({ to: "/home" }); }}>Discard</AlertDialogCancel>
            <AlertDialogAction onClick={() => navigate({ to: "/home" })}>Keep & leave</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
