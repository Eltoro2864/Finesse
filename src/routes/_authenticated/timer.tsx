import { createFileRoute } from "@tanstack/react-router";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/finesse/ui";
import { TimerDial } from "@/components/finesse/TimerDial";
import { usePersistentTimer } from "@/components/finesse/useTimer";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/timer")({
  head: () => ({ meta: [{ title: "Timer — FINESSE" }, { name: "description", content: "Countdown, hold and rest timers." }, { property: "og:title", content: "Timer — FINESSE" }, { property: "og:description", content: "Countdown, hold and rest timers." }] }),
  component: TimerPage,
});

const PRESETS = [
  { label: "Rest 30s", s: 30 }, { label: "Rest 60s", s: 60 }, { label: "Rest 90s", s: 90 },
  { label: "Hold 20s", s: 20 }, { label: "Hold 45s", s: 45 }, { label: "3 min", s: 180 }, { label: "5 min", s: 300 },
];

function TimerPage() {
  const t = usePersistentTimer("finesse-standalone-timer", 60);
  return (
    <div>
      <PageHeader eyebrow="Tools" title="Timer">Keeps counting if you switch screens.</PageHeader>
      <div className="card-surface px-5 py-10">
        <TimerDial remaining={t.remaining} duration={t.duration} label={t.remaining === 0 ? "Done" : t.running ? "Running" : "Ready"} />
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button variant="outline" size="icon" className="size-14" onClick={t.reset} aria-label="Reset"><RotateCcw className="size-5" /></Button>
          <Button size="icon" className="size-20 [&_svg]:size-7" onClick={t.running ? t.pause : t.start} aria-label={t.running ? "Pause" : "Start"}>
            {t.running ? <Pause className="fill-current" /> : <Play className="fill-current" />}
          </Button>
          <div className="size-14" />
        </div>
        <div className="mx-auto mt-8 flex max-w-md flex-wrap justify-center gap-2">
          {PRESETS.map((p) => (
            <button key={p.label} onClick={() => t.set(p.s)} className={cn("rounded-full border px-4 py-2 text-sm font-medium transition-colors", t.duration === p.s ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>{p.label}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
