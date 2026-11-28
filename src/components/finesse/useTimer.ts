import { useEffect, useRef, useState } from "react";
import { createTimer, isRunning, pause, remainingOf, reset, start, type TimerState } from "@/lib/timer";

/** Countdown persisted to localStorage so it keeps time across screens and app switches. */
export function usePersistentTimer(key: string, duration: number, onDone?: () => void) {
  const [t, setT] = useState<TimerState>(() => createTimer(duration));
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [, tick] = useState(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    let restored = createTimer(duration);
    try {
      const raw = localStorage.getItem(key);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object" && "duration" in parsed && "remaining" in parsed && "endsAt" in parsed && typeof parsed.duration === "number" && typeof parsed.remaining === "number" && (parsed.endsAt === null || typeof parsed.endsAt === "number")) {
        restored = parsed as TimerState;
        if (restored.endsAt !== null && remainingOf(restored) === 0) {
          restored = { ...restored, endsAt: null, remaining: 0 };
          doneRef.current?.();
        }
      }
    } catch { /* A corrupt or unavailable device store starts a fresh timer. */ }
    setT(restored);
    setLoadedKey(key);
    // Duration updates belong to the explicit set() action, not a storage reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => { if (loadedKey === key) { try { localStorage.setItem(key, JSON.stringify(t)); } catch { /* storage unavailable */ } } }, [key, t, loadedKey]);
  useEffect(() => {
    if (loadedKey !== key || !isRunning(t)) return;
    const id = setInterval(() => {
      tick((n) => n + 1);
      if (remainingOf(t) <= 0) {
        setT((cur) => ({ ...pause(cur), remaining: 0 }));
        if ("vibrate" in navigator) navigator.vibrate?.(300);
        doneRef.current?.();
      }
    }, 250);
    return () => clearInterval(id);
  }, [t, loadedKey, key]);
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
