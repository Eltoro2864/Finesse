import { useEffect } from "react";
import { useEnrollment, useMe, useSchedule } from "@/lib/data";
import { notify } from "@/lib/notifications";
import { todayISO } from "@/lib/dates";

/** Shows a workout reminder at the chosen time while FINESSE is open (in any tab). */
export function ReminderWatcher() {
  const me = useMe();
  const enr = useEnrollment();
  const sched = useSchedule(enr.data?.id);
  useEffect(() => {
    const p = me.data?.profile;
    if (!p?.notifications_enabled) return;
    const check = () => {
      const today = todayISO();
      const key = `finesse-reminded-${today}`;
      if (localStorage.getItem(key)) return;
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      if (hhmm < p.reminder_time.slice(0, 5)) return;
      const due = sched.data?.find((s) => s.scheduled_date === today && s.status === "scheduled");
      if (!due) return;
      notify("Time to train", `${due.program_sessions?.name ?? "Your workout"} is scheduled for today.`);
      localStorage.setItem(key, "1");
    };
    check();
    const id = setInterval(check, 60_000);
    return () => clearInterval(id);
  }, [me.data, sched.data]);
  return null;
}
