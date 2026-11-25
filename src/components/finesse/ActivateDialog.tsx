import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { activatePlan, useInvalidate, useMe } from "@/lib/data";
import { WEEKDAYS, todayISO } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function ActivateDialog({ program, open, onOpenChange }: { program: { id: string; name: string } | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const me = useMe();
  const invalidate = useInvalidate();
  const [days, setDays] = useState<number[] | null>(null);
  const [start, setStart] = useState(todayISO());
  const [unsched, setUnsched] = useState(false);
  const [busy, setBusy] = useState(false);
  const chosen = days ?? me.data?.profile?.workout_days ?? [1, 3, 5];

  async function go() {
    if (!program || !me.data) return;
    setBusy(true);
    try {
      await activatePlan({ userId: me.data.user.id, programId: program.id, workoutDays: chosen, startOn: start, unscheduled: unsched });
      await invalidate("enrollment", "schedule");
      toast.success(`${program.name} is now your active plan`);
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not activate plan");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl">
        <DialogHeader>
          <DialogTitle>Follow {program?.name}</DialogTitle>
          <DialogDescription>Completed sessions are kept if you've followed this plan before.</DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-xl border p-3">
            <div><p className="text-sm font-medium">Leave workouts unscheduled</p><p className="text-xs text-muted-foreground">Place them yourself from the calendar.</p></div>
            <Switch checked={unsched} onCheckedChange={setUnsched} />
          </div>
          {!unsched && (
            <>
              <div className="space-y-1.5"><Label>Start date</Label><Input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="rounded-xl" /></div>
              <div className="space-y-2">
                <Label>Training days</Label>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAYS.map((d, i) => (
                    <button key={d} type="button" onClick={() => setDays(chosen.includes(i) ? chosen.filter((x) => x !== i) : [...chosen, i].sort())} className={cn("h-10 w-12 rounded-full border text-sm font-medium", chosen.includes(i) ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>{d}</button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
        <DialogFooter><Button onClick={go} disabled={busy || (!unsched && chosen.length === 0)}>{busy ? "Activating…" : "Activate plan"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
