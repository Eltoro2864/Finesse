import { useState } from "react";
import { toast } from "sonner";
import { Search, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORY_LABELS, useExercises, useInvalidate, useMe, type Exercise } from "@/lib/data";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function ExerciseForm({ initial, onSaved, allowShared }: { initial?: Exercise; onSaved: (e: Exercise) => void; allowShared?: boolean }) {
  const me = useMe();
  const invalidate = useInvalidate();
  const [f, setF] = useState({
    name: initial?.name ?? "", category: initial?.category ?? "full_body", description: initial?.description ?? "",
    equipment: initial?.equipment ?? "None", instructions: (initial?.instructions ?? []).join("\n"), form_tips: (initial?.form_tips ?? []).join("\n"),
    easier_variation: initial?.easier_variation ?? "", safety_notes: initial?.safety_notes ?? "",
    default_sets: initial?.default_sets ?? 3, default_reps: initial?.default_reps ?? 10, default_hold_seconds: initial?.default_hold_seconds ?? 0,
  });
  const [shared, setShared] = useState(initial ? initial.created_by === null : false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const row = {
      name: f.name, category: f.category, description: f.description, equipment: f.equipment || "None",
      instructions: f.instructions.split("\n").map((s) => s.trim()).filter(Boolean),
      form_tips: f.form_tips.split("\n").map((s) => s.trim()).filter(Boolean),
      easier_variation: f.easier_variation || null, safety_notes: f.safety_notes || null,
      default_sets: f.default_sets, default_reps: f.default_hold_seconds ? null : f.default_reps, default_hold_seconds: f.default_hold_seconds || null,
      created_by: allowShared && shared ? null : (initial ? initial.created_by : me.data?.user.id ?? null),
    };
    const r = initial
      ? await supabase.from("exercises").update(row).eq("id", initial.id).select().single()
      : await supabase.from("exercises").insert(row).select().single();
    if (r.error) return toast.error(r.error.message);
    await invalidate("exercises");
    toast.success(initial ? "Exercise updated" : "Exercise created");
    onSaved(r.data);
  }
  return (
    <form onSubmit={save} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 space-y-1.5"><Label>Name</Label><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div className="space-y-1.5"><Label>Category</Label>
          <Select value={f.category} onValueChange={(v) => setF({ ...f, category: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(CATEGORY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select>
        </div>
        <div className="space-y-1.5"><Label>Equipment</Label><Input value={f.equipment} onChange={(e) => setF({ ...f, equipment: e.target.value })} /></div>
      </div>
      <div className="space-y-1.5"><Label>Description</Label><Textarea rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
      <div className="space-y-1.5"><Label>Instructions (one step per line)</Label><Textarea rows={3} value={f.instructions} onChange={(e) => setF({ ...f, instructions: e.target.value })} /></div>
      <div className="space-y-1.5"><Label>Form reminders (one per line)</Label><Textarea rows={2} value={f.form_tips} onChange={(e) => setF({ ...f, form_tips: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5"><Label>Easier variation</Label><Input value={f.easier_variation} onChange={(e) => setF({ ...f, easier_variation: e.target.value })} /></div>
        <div className="space-y-1.5"><Label>Safety note</Label><Input value={f.safety_notes} onChange={(e) => setF({ ...f, safety_notes: e.target.value })} /></div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1.5"><Label>Sets</Label><Input type="number" min={1} value={f.default_sets} onChange={(e) => setF({ ...f, default_sets: Number(e.target.value) || 1 })} /></div>
        <div className="space-y-1.5"><Label>Reps</Label><Input type="number" min={0} value={f.default_reps} onChange={(e) => setF({ ...f, default_reps: Number(e.target.value) })} /></div>
        <div className="space-y-1.5"><Label>Hold (s)</Label><Input type="number" min={0} value={f.default_hold_seconds} onChange={(e) => setF({ ...f, default_hold_seconds: Number(e.target.value) })} /></div>
      </div>
      {allowShared && <label className="flex items-center justify-between rounded-xl border p-3 text-sm"><span>Add to the shared FINESSE library</span><Switch checked={shared} onCheckedChange={setShared} /></label>}
      <Button type="submit" className="w-full">{initial ? "Save exercise" : "Create exercise"}</Button>
    </form>
  );
}

export function ExercisePicker({ open, onOpenChange, onPick }: { open: boolean; onOpenChange: (o: boolean) => void; onPick: (e: Exercise) => void }) {
  const ex = useExercises();
  const me = useMe();
  const [q, setQ] = useState("");
  const list = (ex.data ?? []).filter((e) => e.name.toLowerCase().includes(q.toLowerCase()) || e.category.includes(q.toLowerCase()));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl">
        <DialogHeader><DialogTitle>Add exercise</DialogTitle></DialogHeader>
        <Tabs defaultValue="library">
          <TabsList className="w-full"><TabsTrigger value="library" className="flex-1">Library</TabsTrigger><TabsTrigger value="custom" className="flex-1"><Plus className="size-3.5" />Custom</TabsTrigger></TabsList>
          <TabsContent value="library" className="mt-4">
            <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search exercises" className="pl-9" /></div>
            <ul className="mt-3 max-h-80 space-y-1 overflow-y-auto">
              {list.map((e) => (
                <li key={e.id}><button onClick={() => onPick(e)} className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left hover:bg-muted">
                  <span className="text-sm font-medium">{e.name}{e.created_by && <span className="ml-2 text-xs text-muted-foreground">custom</span>}</span><span className="text-xs text-muted-foreground">{CATEGORY_LABELS[e.category]}</span>
                </button></li>
              ))}
              {list.length === 0 && <li className="p-3 text-sm text-muted-foreground">No matches. Create a custom exercise.</li>}
            </ul>
          </TabsContent>
          <TabsContent value="custom" className="mt-4"><ExerciseForm onSaved={onPick} allowShared={me.data?.isOwner} /></TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
