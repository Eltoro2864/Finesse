import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-ink" />
      <rect x="10" y="8" width="3.2" height="16" rx="1.6" className="fill-ink-foreground" />
      <rect x="10" y="8" width="12" height="3.2" rx="1.6" className="fill-ink-foreground" />
      <rect x="10" y="14.4" width="8" height="3.2" rx="1.6" className="fill-ink-foreground" />
      <circle cx="21.5" cy="22.4" r="2" className="fill-accent" />
    </svg>
  );
}

export function Wordmark({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span
        className={cn(
          "font-display text-[15px] font-semibold tracking-[0.32em]",
          inverted ? "text-ink-foreground" : "text-foreground",
        )}
      >
        FINESSE
      </span>
    </span>
  );
}
