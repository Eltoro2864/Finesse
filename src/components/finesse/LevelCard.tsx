import { Flame, Trophy } from "lucide-react";
import { useRestDays } from "@/lib/data";
import { dayStreak, levelInfo, totalXp, type XpLog } from "@/lib/xp";
import { Card, ProgressBar } from "./ui";

export function LevelCard({ logs }: { logs: XpLog[] }) {
  const rest = useRestDays();
  const xp = totalXp(logs);
  const lv = levelInfo(xp);
  const streak = dayStreak(logs, rest.data ?? []);
  return (
    <Card>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground"><Trophy className="size-5" /></span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Level {lv.level}</p>
            <p className="truncate font-display text-xl font-semibold">{lv.rank}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5">
          <Flame className="size-4 text-accent" />
          <span className="text-sm font-semibold tabular">{streak}</span>
          <span className="text-xs text-muted-foreground">day streak</span>
        </div>
      </div>
      <ProgressBar className="mt-4" value={(lv.into / lv.needed) * 100} />
      <p className="mt-2 text-xs text-muted-foreground"><span className="tabular">{lv.into}/{lv.needed} XP</span> to level {lv.level + 1} · Rest days you plan on the Calendar keep your streak safe.</p>
    </Card>
  );
}
