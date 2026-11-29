import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowLeft, ArrowUp, ChevronDown, Copy, Globe, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { addToActiveSchedule, useInvalidate, useMe, useProgramSessions, type SessionWithExercises } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Empty, Loading, Pill } from "@/components/finesse/ui";
import { ExercisePicker } from "@/components/finesse/ExercisePicker";
import { targetLabel } from "@/components/finesse/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/plans_/$planId")({
  head: () => ({ meta: [{ title: "Plan builder — FINESSE" }, { name: "description", content: "Organise weeks, workouts and exercises." }, { property: "og:title", content: "Plan builder — FINESSE" }, { property: "og:description", content: "Organise weeks, workouts and exercises." }] }),
  component: Builder,
});

function Builder() {
  const { planId } = Route.useParams();
  const me = useMe();
  const invalidate = useInvalidate();
  const plan = useQuery({ queryKey: ["plan", planId], queryFn: async () => (await supabase.from("programs").select("*").eq("id", planId).maybeSingle()).data });
  const sessions = useProgramSessions(planId);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  if (plan.isLoading || sessions.isLoading) return <Loading />;
  const p = plan.data;
  if (!p) return <Empty title="Plan not found" action={<Button asChild><Link to="/plans">Back to plans</Link></Button>} />;
  const isOwner = !!me.data?.isOwner;
  const editable = p.owner_id === me.data?.user.id || (p.owner_id === null && isOwner);
  const all = sessions.data ?? [];
  const refresh = () => invalidate("program-sessions", "plan", "programs", "session", "schedule");
  async function syncNew(sessionId: string) {
    const uid = me.data?.user.id;
    if (!uid) return;
    try { if (await addToActiveSchedule(uid, planId, sessionId)) toast.success("Added to your Unscheduled list on the Calendar"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Could not add to your calendar"); }
  }

  async function updatePlan(patch: any) {
    const { error } = await supabase.from("programs").update(patch).eq("id", planId);
    if (error) return toast.error(error.message);
    refresh();
  }
  async function addWorkout(week: number) {
    const pos = all.filter((s) => s.week === week).length + 1;
    const { data, error } = await supabase.from("program_sessions").insert({ program_id: planId, week, position: pos, name: `Workout ${pos}` }).select().single();
    if (error) return toast.error(error.message);
    setOpenId(data.id);
    await syncNew(data.id);
    refresh();
  }
  async function swap(a: { id: string; position: number }, b: { id: string; position: number }, table: "program_sessions" | "session_exercises") {
    await supabase.from(table).update({ position: b.position }).eq("id", a.id);
    await supabase.from(table).update({ position: a.position }).eq("id", b.id);
    refresh();
  }
  async function dupWorkout(s: SessionWithExercises) {
    const { data, error } = await supabase.from("program_sessions").insert({ program_id: planId, week: s.week, position: all.filter((x) => x.week === s.week).length + 1, name: `${s.name} (copy)`, description: s.description, est_minutes: s.est_minutes }).select().single();
    if (error) return toast.error(error.message);
    if (s.session_exercises.length) await supabase.from("session_exercises").insert(s.session_exercises.map((e) => ({ session_id: data.id, exercise_id: e.exercise_id, position: e.position, sets: e.sets, reps: e.reps, hold_seconds: e.hold_seconds, rest_seconds: e.rest_seconds, notes: e.notes })));
    toast.success("Workout duplicated");
    await syncNew(data.id);
    refresh();
  }
  async function delWorkout(id: string) {
    if (!confirm("Delete this workout?")) return;
    await supabase.from("program_sessions").delete().eq("id", id);
    refresh();
  }
  async function patchSession(id: string, patch: any) {
    const { error } = await supabase.from("program_sessions").update(patch).eq("id", id);
    if (error) toast.error(error.message); else refresh();
  }
  async function patchSE(id: string, patch: any) {
    const { error } = await supabase.from("session_exercises").update(patch).eq("id", id);
    if (error) toast.error(error.message); else refresh();
  }
  async function removeWeek() {
    if (p!.weeks <= 1) return;
    if (all.some((s) => s.week === p!.weeks) && !confirm(`Week ${p!.weeks} has workouts. Delete them too?`)) return;
    await supabase.from("program_sessions").delete().eq("program_id", planId).eq("week", p!.weeks);
    updatePlan({ weeks: p!.weeks - 1 });
  }

  const weeks = Array.from({ length: p.weeks }, (_, i) => i + 1);

  return (
    <div className="animate-rise">
      <Link to="/plans" className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Plans</Link>
      {!editable && <div className="mb-4 rounded-xl bg-muted p-3 text-sm text-muted-foreground">You're viewing a published plan. Use “Copy to my plans” on the Plans page to customise it.</div>}

      <div className="card-surface p-5 md:p-6">
        <p className="eyebrow">Plan details</p>
        {editable ? (
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2"><Label>Name</Label><Input defaultValue={p.name} onBlur={(e) => e.target.value !== p.name && e.target.value && updatePlan({ name: e.target.value })} className="font-display text-lg font-semibold" /></div>
            <div className="space-y-1.5"><Label>Description</Label><Textarea defaultValue={p.description} onBlur={(e) => e.target.value !== p.description && updatePlan({ description: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Goals</Label><Textarea defaultValue={p.goals} onBlur={(e) => e.target.value !== p.goals && updatePlan({ goals: e.target.value })} /></div>
            {isOwner && (
              <label className="flex items-center justify-between rounded-xl border p-3 md:col-span-2">
                <span><span className="flex items-center gap-2 text-sm font-medium"><Globe className="size-4" />Publish to invited members</span><span className="text-xs text-muted-foreground">Members can follow and copy it, but never edit it.</span></span>
                <Switch checked={p.is_published} onCheckedChange={(v) => updatePlan({ is_published: v })} />
              </label>
            )}
          </div>
        ) : (
          <>
            <h1 className="mt-2 text-2xl font-semibold">{p.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
            {p.goals && <p className="mt-3 text-sm"><span className="font-semibold">Goals: </span>{p.goals}</p>}
          </>
        )}
      </div>

      <div className="mt-8 space-y-8">
        {weeks.map((w) => {
          const list = all.filter((s) => s.week === w);
          return (
            <section key={w}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">Week {w} <span className="ml-1 text-sm font-normal text-muted-foreground">{list.length} workouts</span></h2>
                {editable && <Button size="sm" variant="ghost" onClick={() => addWorkout(w)}><Plus />Workout</Button>}
              </div>
              {list.length === 0 && <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">No workouts this week{editable ? " — add one, or keep it as a recovery week." : "."}</p>}
              <div className="space-y-2">
                {list.map((s, idx) => {
                  const open = openId === s.id;
                  return (
                    <div key={s.id} className="card-surface overflow-hidden">
                      <button onClick={() => setOpenId(open ? null : s.id)} className="flex w-full items-center gap-3 p-4 text-left">
                        <span className="flex size-8 items-center justify-center rounded-full bg-muted font-display text-sm font-semibold">{idx + 1}</span>
                        <span className="min-w-0 flex-1"><span className="block font-medium">{s.name}</span><span className="text-xs text-muted-foreground">{s.session_exercises.length} exercises · {s.est_minutes} min</span></span>
                        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
                      </button>
                      {open && (
                        <div className="border-t bg-background/60 p-4">
                          {editable && (
                            <div className="grid gap-3 md:grid-cols-6">
                              <div className="space-y-1 md:col-span-3"><Label className="text-xs">Workout name</Label><Input defaultValue={s.name} onBlur={(e) => e.target.value && e.target.value !== s.name && patchSession(s.id, { name: e.target.value })} /></div>
                              <div className="space-y-1"><Label className="text-xs">Minutes</Label><Input type="number" defaultValue={s.est_minutes} onBlur={(e) => patchSession(s.id, { est_minutes: Number(e.target.value) || 1 })} /></div>
                              <div className="space-y-1 md:col-span-2"><Label className="text-xs">Week</Label>
                                <Select value={String(s.week)} onValueChange={(v) => patchSession(s.id, { week: Number(v), position: all.filter((x) => x.week === Number(v)).length + 1 })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{weeks.map((x) => <SelectItem key={x} value={String(x)}>Week {x}</SelectItem>)}</SelectContent></Select>
                              </div>
                              <div className="space-y-1 md:col-span-6"><Label className="text-xs">Description</Label><Input defaultValue={s.description} onBlur={(e) => e.target.value !== s.description && patchSession(s.id, { description: e.target.value })} /></div>
                            </div>
                          )}
                          <ol className="mt-4 space-y-2">
                            {s.session_exercises.map((se, i) => (
                              <li key={se.id} className="rounded-xl border bg-card p-3">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-semibold">{i + 1}. {se.exercises?.name}</span>
                                  {editable ? (
                                    <span className="flex">
                                      <Button size="icon" variant="ghost" className="size-8" disabled={i === 0} onClick={() => swap(se, s.session_exercises[i - 1]!, "session_exercises")} aria-label="Move up"><ArrowUp /></Button>
                                      <Button size="icon" variant="ghost" className="size-8" disabled={i === s.session_exercises.length - 1} onClick={() => swap(se, s.session_exercises[i + 1]!, "session_exercises")} aria-label="Move down"><ArrowDown /></Button>
                                      <Button size="icon" variant="ghost" className="size-8" onClick={async () => { await supabase.from("session_exercises").delete().eq("id", se.id); refresh(); }} aria-label="Remove"><Trash2 /></Button>
                                    </span>
                                  ) : <span className="text-sm tabular">{targetLabel(se)}</span>}
                                </div>
                                {editable && (
                                  <div className="mt-2 grid grid-cols-4 gap-2">
                                    <NumField label="Sets" v={se.sets} onSave={(n) => patchSE(se.id, { sets: Math.max(1, n) })} />
                                    <NumField label="Reps" v={se.reps ?? 0} onSave={(n) => patchSE(se.id, { reps: n || null, hold_seconds: n ? null : se.hold_seconds })} />
                                    <NumField label="Hold s" v={se.hold_seconds ?? 0} onSave={(n) => patchSE(se.id, { hold_seconds: n || null, reps: n ? null : se.reps })} />
                                    <NumField label="Rest s" v={se.rest_seconds} onSave={(n) => patchSE(se.id, { rest_seconds: n })} />
                                    <div className="col-span-4"><Input placeholder="Notes / cues for this workout" defaultValue={se.notes ?? ""} onBlur={(e) => e.target.value !== (se.notes ?? "") && patchSE(se.id, { notes: e.target.value || null })} className="h-9" /></div>
                                  </div>
                                )}
                              </li>
                            ))}
                          </ol>
                          {editable && (
                            <div className="mt-4 flex flex-wrap gap-2">
                              <Button size="sm" onClick={() => setPickerFor(s.id)}><Plus />Add exercise</Button>
                              <Button size="sm" variant="ghost" disabled={idx === 0} onClick={() => swap(s, list[idx - 1]!, "program_sessions")}><ArrowUp />Earlier</Button>
                              <Button size="sm" variant="ghost" disabled={idx === list.length - 1} onClick={() => swap(s, list[idx + 1]!, "program_sessions")}><ArrowDown />Later</Button>
                              <Button size="sm" variant="ghost" onClick={() => dupWorkout(s)}><Copy />Duplicate</Button>
                              <Button size="sm" variant="ghost" className="text-destructive" onClick={() => delWorkout(s.id)}><Trash2 />Delete</Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      {editable && (
        <div className="mt-8 flex gap-2">
          <Button variant="outline" onClick={() => updatePlan({ weeks: p.weeks + 1 })}><Plus />Add week</Button>
          {p.weeks > 1 && <Button variant="ghost" onClick={removeWeek}>Remove last week</Button>}
        </div>
      )}
      <p className="mt-6 text-xs text-muted-foreground"><Pill>Tip</Pill> Changes save automatically. If you are following this plan, new workouts land in Unscheduled on your Calendar.</p>

      <ExercisePicker open={!!pickerFor} onOpenChange={(o) => !o && setPickerFor(null)} onPick={async (e) => {
        const sid = pickerFor!;
        const pos = (all.find((s) => s.id === sid)?.session_exercises.length ?? 0) + 1;
        const { error } = await supabase.from("session_exercises").insert({ session_id: sid, exercise_id: e.id, position: pos, sets: e.default_sets, reps: e.default_hold_seconds ? null : e.default_reps ?? 10, hold_seconds: e.default_hold_seconds, rest_seconds: 60 });
        if (error) return toast.error(error.message);
        setPickerFor(null);
        toast.success(`${e.name} added`);
        refresh();
      }} />
    </div>
  );
}

function NumField({ label, v, onSave }: { label: string; v: number; onSave: (n: number) => void }) {
  return (
    <label className="space-y-1"><span className="text-[11px] text-muted-foreground">{label}</span>
      <Input type="number" min={0} defaultValue={v} onBlur={(e) => Number(e.target.value) !== v && onSave(Number(e.target.value) || 0)} className="h-9 tabular" />
    </label>
  );
}
