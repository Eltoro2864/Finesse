import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, ChevronRight } from "lucide-react";
import { CATEGORY_LABELS, useExercises } from "@/lib/data";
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
  if (ex.isLoading) return <Loading />;
  const list = (ex.data ?? []).filter((e) => (!cat || e.category === cat) && (e.name + " " + e.description + " " + e.equipment).toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader eyebrow={`${ex.data?.length ?? 0} exercises`} title="Library" />
      <div className="relative"><Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, muscle or equipment" className="h-12 rounded-full bg-card pl-11" /></div>
      <div className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1">
        {[null, ...Object.keys(CATEGORY_LABELS)].map((c) => (
          <button key={c ?? "all"} onClick={() => setCat(c)} className={cn("shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium", cat === c ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}>{c ? CATEGORY_LABELS[c] : "All"}</button>
        ))}
      </div>
      <div className="mt-5 grid gap-2 md:grid-cols-2">
        {list.map((e) => (
          <Link key={e.id} to="/library/$exerciseId" params={{ exerciseId: e.id }} className="card-surface flex items-center gap-4 p-4 transition-shadow hover:shadow-lift">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted font-display font-semibold">{e.name.slice(0, 2)}</span>
            <span className="min-w-0 flex-1"><span className="block font-medium">{e.name}</span><span className="block truncate text-xs text-muted-foreground">{e.equipment} · {e.default_hold_seconds ? `${e.default_hold_seconds}s hold` : `${e.default_sets}×${e.default_reps}`}</span></span>
            <Pill>{CATEGORY_LABELS[e.category]}</Pill>
            <ChevronRight className="size-4 text-muted-foreground" />
          </Link>
        ))}
        {list.length === 0 && <p className="text-sm text-muted-foreground">No exercises match your search.</p>}
      </div>
    </div>
  );
}
