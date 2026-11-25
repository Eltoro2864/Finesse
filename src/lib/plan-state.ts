import { useEnrollment, useLogs, useSchedule } from "./data";
import { startOfWeek, toISODate, addDays, todayISO } from "./dates";

export function usePlanState() {
  const enr = useEnrollment();
  const sched = useSchedule(enr.data?.id);
  const logs = useLogs();
  const items = (sched.data ?? []).slice().sort((a, b) => {
    const A = a.program_sessions, B = b.program_sessions;
    return (A?.week ?? 0) - (B?.week ?? 0) || (A?.position ?? 0) - (B?.position ?? 0);
  });
  const today = todayISO();
  const next = items.find((i) => i.status !== "completed");
  const todays = items.filter((i) => i.scheduled_date === today);
  const done = items.filter((i) => i.status === "completed").length;
  const ws = toISODate(startOfWeek(new Date()));
  const we = toISODate(addDays(startOfWeek(new Date()), 6));
  const thisWeek = items.filter((i) => i.scheduled_date && i.scheduled_date >= ws && i.scheduled_date <= we);
  const upcoming = items.filter((i) => i.status === "scheduled" && i.scheduled_date && i.scheduled_date >= today).sort((a, b) => a.scheduled_date!.localeCompare(b.scheduled_date!)).slice(0, 4);
  const unscheduled = items.filter((i) => !i.scheduled_date && i.status !== "completed");
  return {
    loading: enr.isLoading || (enr.data ? sched.isLoading : false) || logs.isLoading,
    enrollment: enr.data,
    program: enr.data?.programs ?? null,
    items, next, todays, done, total: items.length,
    currentWeek: next?.program_sessions?.week ?? (items.at(-1)?.program_sessions?.week ?? 1),
    thisWeek, upcoming, unscheduled,
    logs: logs.data ?? [],
  };
}
