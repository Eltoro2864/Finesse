import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, ShieldAlert, Pencil } from "lucide-react";
import { CATEGORY_LABELS, useExercises, useMe } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, Empty, Loading, Pill } from "@/components/finesse/ui";
import { ExerciseForm } from "@/components/finesse/ExercisePicker";

export const Route = createFileRoute("/_authenticated/library_/$exerciseId")({
  head: () => ({ meta: [{ title: "Exercise — FINESSE" }, { name: "description", content: "Technique, variations and safety notes." }, { property: "og:title", content: "Exercise — FINESSE" }, { property: "og:description", content: "Technique, variations and safety notes." }] }),
  component: Detail,
});

function Detail() {
  const { exerciseId } = Route.useParams();
  const ex = useExercises();
  const me = useMe();
  const [edit, setEdit] = useState(false);
  if (ex.isLoading) return <Loading />;
  const e = ex.data?.find((x) => x.id === exerciseId);
  if (!e) return <Empty title="Exercise not found" />;
  const canEdit = e.created_by === me.data?.user.id || (e.created_by === null && me.data?.isOwner);
  return (
    <div className="animate-rise">
      <Link to="/library" className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Library</Link>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex gap-1.5"><Pill tone="accent">{CATEGORY_LABELS[e.category]}</Pill>{e.created_by && <Pill>Custom</Pill>}</div>
          <h1 className="mt-3 text-3xl font-semibold">{e.name}</h1>
          <p className="mt-2 max-w-xl text-muted-foreground">{e.description}</p>
        </div>
        {canEdit && <Button variant="outline" size="sm" onClick={() => setEdit(true)}><Pencil />Edit</Button>}
      </div>
      <div className="mt-6 grid grid-cols-3 gap-3">
        <div className="card-surface p-4"><p className="eyebrow">Equipment</p><p className="mt-1.5 text-sm font-semibold">{e.equipment}</p></div>
        <div className="card-surface p-4"><p className="eyebrow">Sets</p><p className="mt-1.5 text-sm font-semibold">{e.default_sets}</p></div>
        <div className="card-surface p-4"><p className="eyebrow">{e.default_hold_seconds ? "Hold" : "Reps"}</p><p className="mt-1.5 text-sm font-semibold">{e.default_hold_seconds ? `${e.default_hold_seconds}s` : e.default_reps}</p></div>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card><h3 className="font-semibold">Step by step</h3><ol className="mt-3 space-y-3">{e.instructions.map((s, i) => <li key={i} className="flex gap-3 text-sm"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{i + 1}</span>{s}</li>)}</ol></Card>
        <div className="space-y-4">
          {e.form_tips.length > 0 && <Card><h3 className="font-semibold">Form reminders</h3><ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">{e.form_tips.map((t, i) => <li key={i}>{t}</li>)}</ul></Card>}
          {e.easier_variation && <Card><h3 className="font-semibold">Easier variation</h3><p className="mt-2 text-sm">{e.easier_variation}</p></Card>}
          {e.safety_notes && <div className="flex gap-3 rounded-2xl border border-accent/30 bg-accent/8 p-4 text-sm"><ShieldAlert className="size-5 shrink-0 text-accent" /><p>{e.safety_notes}</p></div>}
        </div>
      </div>
      <Dialog open={edit} onOpenChange={setEdit}><DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl"><DialogHeader><DialogTitle>Edit exercise</DialogTitle></DialogHeader><ExerciseForm initial={e} allowShared={me.data?.isOwner} onSaved={() => setEdit(false)} /></DialogContent></Dialog>
    </div>
  );
}
