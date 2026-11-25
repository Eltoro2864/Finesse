import { formatClock } from "@/lib/timer";
import { cn } from "@/lib/utils";

export function TimerDial({ remaining, duration, label, size = "lg", inverted }: { remaining: number; duration: number; label?: string; size?: "lg" | "md"; inverted?: boolean }) {
  const r = 46, c = 2 * Math.PI * r;
  const pct = duration ? remaining / duration : 0;
  return (
    <div className={cn("relative mx-auto aspect-square", size === "lg" ? "w-64 md:w-72" : "w-44")}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="3" className={inverted ? "stroke-ink-foreground/10" : "stroke-muted"} />
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-accent transition-[stroke-dashoffset] duration-300" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn("font-display font-semibold tabular", size === "lg" ? "text-6xl md:text-7xl" : "text-4xl")}>{formatClock(remaining)}</span>
        {label && <span className={cn("eyebrow mt-2", inverted && "text-ink-muted")}>{label}</span>}
      </div>
    </div>
  );
}
