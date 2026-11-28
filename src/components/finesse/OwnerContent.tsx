import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Save, Pause, Play, Globe } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useExercises, useInvalidate, type Challenge } from "@/lib/data";
import { challengeFormSchema } from "@/lib/challenge-validation";
import { todayISO, addDays, toISODate } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Pill, Loading } from "./ui";

const newChallenge = () => ({ title: "", description: "", goal_type: "workouts", exercise_id: null as string | null, target: 3, start_date: todayISO(), end_date: toISODate(addDays(new Date(), 6)), is_active: true });

export function OwnerContent() {
  const exercises = useExercises();
  const invalidate = useInvalidate();
  const challenges = useQuery({ queryKey: ["admin-challenges"], queryFn: async () => {
    const result = await supabase.from("challenges").select("*").order("start_date", { ascending: false });
    if (result.error) throw new Error(result.error.message);
    return result.data;
  } });
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(newChallenge);
  const [saving, setSaving] = useState(false);

  function edit(challenge?: Challenge) {
    setEditing(challenge?.id ?? "new");
    setForm(challenge ? { title: challenge.title, description: challenge.description, goal_type: challenge.goal_type, exercise_id: challenge.exercise_id, target: challenge.target, start_date: challenge.start_date, end_date: challenge.end_date, is_active: challenge.is_active } : newChallenge());
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    const parsed = challengeFormSchema.safeParse(form);
    if (!parsed.success) return toast.error(parsed.error.issues[0]?.message ?? "Check the challenge details.");
    setSaving(true);
    const row = { ...parsed.data, exercise_id: parsed.data.goal_type === "workouts" ? null : parsed.data.exercise_id };
    const result = editing === "new" ? await supabase.from("challenges").insert(row) : await supabase.from("challenges").update(row).eq("id", editing ?? "");
    setSaving(false);
    if (result.error) return toast.error(result.error.message);
    setEditing(null); await invalidate("admin-challenges", "challenges"); toast.success("Challenge saved");
  }
  async function toggle(challenge: Challenge) {
    const result = await supabase.from("challenges").update({ is_active: !challenge.is_active }).eq("id", challenge.id);
    if (result.error) return toast.error(result.error.message);
    await invalidate("admin-challenges", "challenges");
  }
  return <div className="space-y-8">
    <div className="flex flex-wrap gap-2"><Button variant="outline" asChild><Link to="/plans"><Globe />Manage plans</Link></Button><Button variant="outline" asChild><Link to="/library">Manage exercises</Link></Button></div>
    <section>
      <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Challenges</h2><Button onClick={() => edit()}><Plus />New challenge</Button></div>
      {challenges.isLoading ? <Loading /> : challenges.isError ? <p className="mt-4 text-sm text-destructive">Challenges couldn't load. <Button variant="link" onClick={() => challenges.refetch()}>Retry</Button></p> : <ul className="mt-4 divide-y">{challenges.data?.map((challenge) => <li key={challenge.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
        <div className="min-w-0"><h3 className="font-medium">{challenge.title}</h3><p className="mt-1 text-xs text-muted-foreground">{challenge.start_date} – {challenge.end_date} · Target {challenge.target}</p></div>
        <div className="flex items-center gap-2"><Pill tone={challenge.is_active ? "success" : "muted"}>{challenge.is_active ? "Available" : "Paused"}</Pill><Button size="icon" variant="ghost" aria-label={`Edit ${challenge.title}`} title="Edit challenge" onClick={() => edit(challenge)}><Pencil /></Button><Button size="icon" variant="ghost" aria-label={`${challenge.is_active ? "Pause" : "Resume"} ${challenge.title}`} title={challenge.is_active ? "Pause challenge" : "Resume challenge"} onClick={() => toggle(challenge)}>{challenge.is_active ? <Pause /> : <Play />}</Button></div>
      </li>)}</ul>}
      {challenges.data?.length === 0 && <p className="mt-4 text-sm text-muted-foreground">No challenges yet.</p>}
    </section>
    <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{editing === "new" ? "New challenge" : "Edit challenge"}</DialogTitle></DialogHeader>
      <form onSubmit={save} className="space-y-4">
        <label className="block space-y-1.5"><Label>Title</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label className="block space-y-1.5"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
        <div className="grid grid-cols-2 gap-3"><div className="space-y-1.5"><Label>Goal</Label><Select value={form.goal_type} onValueChange={(goal_type) => setForm({ ...form, goal_type })}><SelectTrigger aria-label="Challenge goal"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="workouts">Workouts</SelectItem><SelectItem value="reps">Repetitions</SelectItem><SelectItem value="hold">Hold seconds</SelectItem></SelectContent></Select></div><label className="space-y-1.5"><Label>Target</Label><Input type="number" required min={1} value={form.target} onChange={(e) => setForm({ ...form, target: Number(e.target.value) })} /></label></div>
        {form.goal_type !== "workouts" && <Select value={form.exercise_id ?? "all"} onValueChange={(value) => setForm({ ...form, exercise_id: value === "all" ? null : value })}><SelectTrigger aria-label="Challenge exercise"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All exercises</SelectItem>{exercises.data?.filter((exercise) => exercise.created_by === null).map((exercise) => <SelectItem key={exercise.id} value={exercise.id}>{exercise.name}</SelectItem>)}</SelectContent></Select>}
        <div className="grid grid-cols-2 gap-3"><label className="space-y-1.5"><Label>Start date</Label><Input type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></label><label className="space-y-1.5"><Label>End date</Label><Input type="date" min={form.start_date} required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></label></div>
        <label className="flex items-center justify-between gap-4"><Label>Available to members</Label><Switch checked={form.is_active} onCheckedChange={(is_active) => setForm({ ...form, is_active })} /></label>
        <Button type="submit" disabled={saving} className="w-full"><Save />{saving ? "Saving…" : "Save challenge"}</Button>
      </form>
    </DialogContent></Dialog>
  </div>;
}

export function OwnerSettings() {
  const settings = useQuery({ queryKey: ["app-settings"], queryFn: async () => {
    const result = await supabase.from("app_settings").select("*").eq("id", 1).single();
    if (result.error) throw new Error(result.error.message);
    return result.data;
  } });
  const [saving, setSaving] = useState(false);
  if (settings.isLoading) return <Loading />;
  if (!settings.data) return <p>Settings couldn't load. <Button variant="link" onClick={() => settings.refetch()}>Retry</Button></p>;
  const current = settings.data;
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setSaving(true);
    const result = await supabase.from("app_settings").update({ welcome_message: String(fields.get("welcome_message") ?? ""), allow_access_requests: fields.get("allow_access_requests") === "on", updated_at: new Date().toISOString() }).eq("id", 1);
    setSaving(false);
    if (result.error) return toast.error(result.error.message);
    await settings.refetch(); toast.success("App settings saved");
  }
  return <form onSubmit={save} className="max-w-xl space-y-6">
    <h2 className="text-lg font-semibold">App settings</h2>
    <label className="block space-y-2"><Label>Welcome message</Label><Textarea name="welcome_message" defaultValue={current.welcome_message} /></label>
    <label className="flex items-center justify-between gap-4"><Label>Allow access requests</Label><Switch name="allow_access_requests" defaultChecked={current.allow_access_requests} /></label>
    <Button disabled={saving} type="submit"><Save />{saving ? "Saving…" : "Save settings"}</Button>
  </form>;
}