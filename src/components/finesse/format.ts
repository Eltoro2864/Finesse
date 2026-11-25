export function targetLabel(se: { reps: number | null; hold_seconds: number | null; sets: number }) {
  const t = se.hold_seconds ? `${se.hold_seconds}s hold` : `${se.reps ?? 0} reps`;
  return `${se.sets} × ${t}`;
}
