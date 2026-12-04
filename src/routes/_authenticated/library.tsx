import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, ChevronRight, Plus, Dumbbell } from "lucide-react";
import { CATEGORY_LABELS, useExercises, useMe } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ExerciseRequestButton } from "@/components/finesse/Community";
import { ExerciseForm } from "@/components/finesse/ExercisePicker";
import { Input } from "@/components/ui/input";
import { Loading, PageHeader, Pill } from "@/components/finesse/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/library")({
  head: () => ({ meta: [{ title: "Exercise library — FINESSE" }, { name: "description", content: "Searchable exercises with technique and safety notes." }, { property: "og:title", content: "Exercise library — FINESSE" }, { property: "og:description", content: "Searchable exercises with technique and safety notes." }] }),
  component: Library,
});

function Library() {
  const ex = useExercises();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const me = useMe();
  const [equipment, setEquipment] = useState("all");
  const [source, setSource] = useState("all");
  const [creating, setCreating] = useState(false);
  if (ex.isLoading) return <Loading />;
  const equipmentOptions = [...new Set((ex.data ?? []).map((e) => e.equipment))].sort();
  const list = (ex.data ?? []).filter((e) => (!cat || e.category === cat) && (equipment === "all" || e.equipment === equipment) && (source === "all" || (source === "official" ? e.created_by === null : e.created_by !== null)) && (e.name + " " + e.description + " " + e.equipment).toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader eyebrow={`${ex.data?.length ?? 0} exercises`} title="Library" action={<div className="flex flex-wrap gap-2">{!me.data?.isOwner && <ExerciseRequestButton />}<Button onClick={() => setCreating(true)}><Plus />New exercise</Button></div>} />
      <div className="relative"><Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, muscle or equipment" className="h-12 rounded-full bg-card pl-11" /></div>
      <div className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1">
        {[null, ...Object.keys(CATEGORY_LABELS)].map((c) => (
          <Button variant={cat === c ? "default" : "outline"} key={c ?? "all"} onClick={() => setCat(c)} aria-pressed={cat === c} className="shrink-0">{c ? CATEGORY_LABELS[c] : "All"}</Button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Select value={equipment} onValueChange={setEquipment}><SelectTrigger aria-label="Filter equipment"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All equipment</SelectItem>{equipmentOptions.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select>
        <Select value={source} onValueChange={setSource}><SelectTrigger aria-label="Filter exercise source"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All exercises</SelectItem><SelectItem value="official">FINESSE library</SelectItem><SelectItem value="custom">My custom exercises</SelectItem></SelectContent></Select>
      </div>
      <div className="mt-5 grid gap-2 md:grid-cols-2">
        {list.map((e) => (
          <Link key={e.id} to="/library/$exerciseId" params={{ exerciseId: e.id }} className="card-surface flex items-center gap-4 p-4 transition-shadow hover:shadow-lift">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted"><Dumbbell className="size-5" /></span>
            <span className="min-w-0 flex-1"><span className="block font-medium">{e.name}</span><span className="block truncate text-xs text-muted-foreground">{e.equipment} · {e.default_hold_seconds ? `${e.default_hold_seconds}s hold` : `${e.default_sets}×${e.default_reps}`}</span></span>
            <span className="hidden sm:block"><Pill>{CATEGORY_LABELS[e.category]}</Pill></span>
            <ChevronRight className="size-4 text-muted-foreground" />
          </Link>
        ))}
        {list.length === 0 && <p className="text-sm text-muted-foreground">No exercises match your search.</p>}
      </div>
      <Dialog open={creating} onOpenChange={setCreating}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>New exercise</DialogTitle></DialogHeader><ExerciseForm allowShared={me.data?.isOwner} onSaved={() => setCreating(false)} /></DialogContent></Dialog>
    </div>
  );
}
