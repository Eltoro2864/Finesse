import { useEffect, useRef, useState } from "react";
import { createTimer, isRunning, pause, remainingOf, reset, start, type TimerState } from "@/lib/timer";

/** Countdown persisted to localStorage so it keeps time across screens and app switches. */
export function usePersistentTimer(key: string, duration: number, onDone?: () => void) {
  const [t, setT] = useState<TimerState>(() => {
    if (typeof window === "undefined") return createTimer(duration);
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as TimerState;
    } catch { /* ignore */ }
    return createTimer(duration);
  });
  const [, tick] = useState(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => { localStorage.setItem(key, JSON.stringify(t)); }, [key, t]);
  useEffect(() => {
    if (!isRunning(t)) return;
    const id = setInterval(() => {
      tick((n) => n + 1);
      if (remainingOf(t) <= 0) {
        setT((cur) => ({ ...pause(cur), remaining: 0 }));
        if ("vibrate" in navigator) navigator.vibrate?.(300);
        doneRef.current?.();
      }
    }, 250);
    return () => clearInterval(id);
  }, [t]);
  return {
    remaining: remainingOf(t),
    duration: t.duration,
    running: isRunning(t),
    start: () => setT((c) => start(c)),
    pause: () => setT((c) => pause(c)),
    reset: () => setT((c) => reset(c)),
    set: (d: number, autoStart = false) => setT(() => (autoStart ? start(createTimer(d)) : createTimer(d))),
  };
}
