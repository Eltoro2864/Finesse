import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Award, Check, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useChallenges, useInvalidate, useLogs, useMe, useSetLogs } from "@/lib/data";
import { challengeProgress } from "@/lib/achievements";
import { fromISODate, todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Empty, Loading, PageHeader, Pill, ProgressBar } from "@/components/finesse/ui";

export const Route = createFileRoute("/_authenticated/challenges")({
  head: () => ({ meta: [{ title: "Challenges — FINESSE" }, { name: "description", content: "Weekly challenges that reward consistency and good technique." }, { property: "og:title", content: "Challenges — FINESSE" }, { property: "og:description", content: "Weekly challenges that reward consistency and good technique." }] }),
  component: Challenges,
});

const unit = (g: string) => (g === "workouts" ? "workouts" : g === "reps" ? "reps" : "seconds");

function Challenges() {
  const ch = useChallenges();
  const logs = useLogs();
  const sets = useSetLogs();
  const me = useMe();
  const invalidate = useInvalidate();
  if (ch.isLoading || logs.isLoading || sets.isLoading) return <Loading />;
  const today = todayISO();
  const list = ch.data?.list ?? [];
  const current = list.filter((c) => c.end_date >= today);
  const past = list.filter((c) => c.end_date < today);

  async function toggle(id: string, joined: boolean) {
    const uid = me.data?.user.id;
    if (!uid) return;
    const r = joined ? await supabase.from("challenge_participants").delete().eq("user_id", uid).eq("challenge_id", id) : await supabase.from("challenge_participants").insert({ user_id: uid, challenge_id: id });
    if (r.error) return toast.error(r.error.message);
    await invalidate("challenges");
    toast.success(joined ? "Left challenge" : "Challenge joined");
  }

  const Row = ({ c }: { c: (typeof list)[number] }) => {
    const joined = !!ch.data?.joined.has(c.id);
    const prog = challengeProgress(c, logs.data ?? [], sets.data ?? []);
    const done = prog >= c.target;
    return (
      <div className="card-surface p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex gap-4">
            <span className={done && joined ? "flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground" : "flex size-12 shrink-0 items-center justify-center rounded-2xl bg-muted"}>{done && joined ? <Award className="size-6" /> : <Trophy className="size-5 text-muted-foreground" />}</span>
            <div>
              <h3 className="font-display text-lg font-semibold">{c.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
              <p className="mt-2 text-xs text-muted-foreground">{fromISODate(c.start_date).toLocaleDateString(undefined, { month: "short", day: "numeric" })} – {fromISODate(c.end_date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</p>
            </div>
          </div>
          {done && joined ? <Pill tone="success"><Check className="mr-1 size-3" />Complete</Pill> : c.end_date >= today && <Button size="sm" variant={joined ? "outline" : "default"} onClick={() => toggle(c.id, joined)}>{joined ? "Joined" : "Join"}</Button>}
        </div>
        {joined && (
          <div className="mt-4">
            <div className="mb-1.5 flex justify-between text-xs"><span className="text-muted-foreground">Progress</span><span className="font-semibold tabular">{Math.min(prog, c.target)} / {c.target} {unit(c.goal_type)}</span></div>
            <ProgressBar value={(prog / c.target) * 100} tone={done ? "success" : "accent"} />
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      <PageHeader eyebrow="This week" title="Challenges">Progress counts automatically from your logged workouts. Quality over quantity — never train through pain.</PageHeader>
      {current.length === 0 ? <Empty title="No active challenges">New challenges will appear here.</Empty> : <div className="space-y-3">{current.map((c) => <Row key={c.id} c={c} />)}</div>}
      {past.length > 0 && <section className="mt-10"><h2 className="eyebrow mb-3">History</h2><div className="space-y-3">{past.map((c) => <Row key={c.id} c={c} />)}</div></section>}
    </div>
  );
}
