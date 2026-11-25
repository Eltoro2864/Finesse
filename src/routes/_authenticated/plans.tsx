import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Copy, MoreHorizontal, Pencil, Plus, Trash2, Eye, Globe, Lock, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { duplicatePlan, useEnrollment, useInvalidate, useLogs, useMe, usePrograms, type Program } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Empty, Loading, PageHeader, Pill } from "@/components/finesse/ui";
import { ActivateDialog } from "@/components/finesse/ActivateDialog";

export const Route = createFileRoute("/_authenticated/plans")({
  head: () => ({ meta: [{ title: "Plans — FINESSE" }, { name: "description", content: "Build, organise and activate workout plans." }, { property: "og:title", content: "Plans — FINESSE" }, { property: "og:description", content: "Build, organise and activate workout plans." }] }),
  component: PlansPage,
});

function PlansPage() {
  const me = useMe();
  const programs = usePrograms();
  const enr = useEnrollment();
  const logs = useLogs();
  const invalidate = useInvalidate();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [activate, setActivate] = useState<Program | null>(null);
  const [del, setDel] = useState<Program | null>(null);
  if (programs.isLoading || me.isLoading) return <Loading />;
  const uid = me.data?.user.id;
  const isOwner = !!me.data?.isOwner;
  const canEdit = (p: Program) => p.owner_id === uid || (p.owner_id === null && isOwner);
  const mine = (programs.data ?? []).filter(canEdit);
  const published = (programs.data ?? []).filter((p) => !canEdit(p));
  const logCount = (pid: string) => (logs.data ?? []).filter((l) => l.program_id === pid).length;

  async function dup(p: Program) {
    if (!uid) return;
    try {
      const np = await duplicatePlan(p.id, uid);
      await invalidate("programs");
      toast.success("Plan duplicated");
      navigate({ to: "/plans/$planId", params: { planId: np.id } });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not duplicate"); }
  }
  async function remove() {
    if (!del) return;
    const { error } = await supabase.from("programs").delete().eq("id", del.id);
    if (error) return toast.error(error.message);
    setDel(null);
    await invalidate("programs", "enrollment", "schedule");
    toast.success("Plan deleted");
  }

  const PlanCard = ({ p }: { p: Program }) => {
    const active = enr.data?.program_id === p.id;
    const editable = canEdit(p);
    return (
      <div className="card-surface flex flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap gap-1.5">
              {active && <Pill tone="accent">Active</Pill>}
              {p.is_published ? <Pill><Globe className="mr-1 size-3" />Published</Pill> : <Pill><Lock className="mr-1 size-3" />Private</Pill>}
              {p.is_sample && <Pill>Sample</Pill>}
            </div>
            <h3 className="mt-3 font-display text-lg font-semibold">{p.name}</h3>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description || "No description yet."}</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Plan options"><MoreHorizontal /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild><Link to="/plans/$planId" params={{ planId: p.id }}>{editable ? <><Pencil />Edit</> : <><Eye />View</>}</Link></DropdownMenuItem>
              <DropdownMenuItem onClick={() => dup(p)}><Copy />{editable ? "Duplicate" : "Copy to my plans"}</DropdownMenuItem>
              {editable && <DropdownMenuItem className="text-destructive" onClick={() => setDel(p)}><Trash2 />Delete</DropdownMenuItem>}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="mt-4 flex gap-4 text-xs text-muted-foreground"><span>{p.weeks} weeks</span><span className="inline-flex items-center gap-1"><CheckCircle2 className="size-3" />{logCount(p.id)} workouts logged</span></div>
        <div className="mt-5 flex gap-2">
          <Button size="sm" variant={active ? "outline" : "default"} onClick={() => setActivate(p)}>{active ? "Update schedule" : "Activate"}</Button>
          <Button size="sm" variant="ghost" asChild><Link to="/plans/$planId" params={{ planId: p.id }}>{editable ? "Open builder" : "View"}</Link></Button>
        </div>
      </div>
    );
  };

  return (
    <div>
      <PageHeader eyebrow="Plan builder" title="Plans" action={<Button onClick={() => setCreating(true)}><Plus />New plan</Button>}>
        Build your own programs, or follow one published by FINESSE.
      </PageHeader>
      <section>
        <h2 className="eyebrow mb-3">{isOwner ? "Your plans & FINESSE plans" : "My plans"}</h2>
        {mine.length === 0 ? <Empty title="No plans yet" action={<Button onClick={() => setCreating(true)}><Plus />Create a plan</Button>}>Create a plan, add weeks and workouts, then activate it.</Empty> : (
          <div className="grid gap-4 md:grid-cols-2">{mine.map((p) => <PlanCard key={p.id} p={p} />)}</div>
        )}
      </section>
      {published.length > 0 && (
        <section className="mt-10">
          <h2 className="eyebrow mb-3">Published by FINESSE</h2>
          <div className="grid gap-4 md:grid-cols-2">{published.map((p) => <PlanCard key={p.id} p={p} />)}</div>
        </section>
      )}
      <CreatePlanDialog open={creating} onOpenChange={setCreating} />
      <ActivateDialog program={activate} open={!!activate} onOpenChange={(o) => !o && setActivate(null)} />
      <AlertDialog open={!!del} onOpenChange={(o) => !o && setDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Delete “{del?.name}”?</AlertDialogTitle><AlertDialogDescription>This removes its weeks, workouts and schedule. Your logged workout history is kept.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={remove}>Delete</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CreatePlanDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const me = useMe();
  const navigate = useNavigate();
  const invalidate = useInvalidate();
  const [f, setF] = useState({ name: "", description: "", goals: "", weeks: 6 });
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!me.data) return;
    const { data, error } = await supabase.from("programs").insert({ ...f, owner_id: me.data.user.id }).select().single();
    if (error) return toast.error(error.message);
    await invalidate("programs");
    onOpenChange(false);
    navigate({ to: "/plans/$planId", params: { planId: data.id } });
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl">
        <DialogHeader><DialogTitle>New plan</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-1.5"><Label>Name</Label><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Pre-season strength" /></div>
          <div className="space-y-1.5"><Label>Description</Label><Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Goals</Label><Textarea value={f.goals} onChange={(e) => setF({ ...f, goals: e.target.value })} placeholder="e.g. 20 clean push-ups, 60s plank" /></div>
          <div className="space-y-1.5"><Label>Duration (weeks)</Label><Input type="number" min={1} max={52} value={f.weeks} onChange={(e) => setF({ ...f, weeks: Number(e.target.value) || 1 })} /></div>
          <DialogFooter><Button type="submit">Create & open builder</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
