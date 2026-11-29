import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { planDates, programOrder } from "./schedule";
import { fromISODate } from "./dates";

export type Profile = Tables<"profiles">;
export type Exercise = Tables<"exercises">;
export type Program = Tables<"programs">;
export type ProgramSession = Tables<"program_sessions">;
export type SessionExercise = Tables<"session_exercises">;
export type Scheduled = Tables<"scheduled_sessions">;
export type WorkoutLog = Tables<"workout_logs">;
export type SetLog = Tables<"set_logs">;
export type Challenge = Tables<"challenges">;

export type SessionWithExercises = ProgramSession & {
  session_exercises: (SessionExercise & { exercises: Exercise | null })[];
};

function must<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

/** Like must(), for list queries: never null. */
function rows<T>(r: { data: T[] | null; error: { message: string } | null }): T[] {
  if (r.error) throw new Error(r.error.message);
  return r.data ?? [];
}

export const CATEGORY_LABELS: Record<string, string> = {
  arms: "Arms",
  core: "Core",
  upper_body: "Upper body",
  lower_body: "Lower body",
  full_body: "Full body",
};

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const profile = must(await supabase.from("profiles").select("*").eq("id", u.user.id).maybeSingle());
      const roles = rows(await supabase.from("user_roles").select("role").eq("user_id", u.user.id));
      return { user: u.user, profile: profile as Profile | null, isOwner: roles.some((r) => r.role === "owner") };
    },
  });
}

export function useEnrollment() {
  return useQuery({
    queryKey: ["enrollment"],
    queryFn: async () =>
      must(
        await supabase
          .from("enrollments")
          .select("*, programs(*)")
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ),
  });
}

export function usePrograms() {
  return useQuery({
    queryKey: ["programs"],
    queryFn: async () => must(await supabase.from("programs").select("*").order("created_at")),
  });
}

export function useProgramSessions(programId: string | undefined) {
  return useQuery({
    queryKey: ["program-sessions", programId],
    enabled: !!programId,
    queryFn: async () => {
      const rows = must(
        await supabase
          .from("program_sessions")
          .select("*, session_exercises(*, exercises(*))")
          .eq("program_id", programId!),
      ) as SessionWithExercises[];
      rows.sort(programOrder);
      rows.forEach((r) => r.session_exercises.sort((a, b) => a.position - b.position));
      return rows;
    },
  });
}

export function useSession(sessionId: string) {
  return useQuery({
    queryKey: ["session", sessionId],
    queryFn: async () => {
      const r = must(
        await supabase
          .from("program_sessions")
          .select("*, session_exercises(*, exercises(*)), programs(name)")
          .eq("id", sessionId)
          .maybeSingle(),
      ) as (SessionWithExercises & { programs: { name: string } | null }) | null;
      r?.session_exercises.sort((a, b) => a.position - b.position);
      return r;
    },
  });
}

export function useSchedule(enrollmentId: string | undefined) {
  return useQuery({
    queryKey: ["schedule", enrollmentId],
    enabled: !!enrollmentId,
    queryFn: async () =>
      must(
        await supabase
          .from("scheduled_sessions")
          .select("*, program_sessions(id, name, week, position, est_minutes)")
          .eq("enrollment_id", enrollmentId!)
          .order("scheduled_date"),
      ),
  });
}

export function useRestDays() {
  return useQuery({
    queryKey: ["rest-days"],
    queryFn: async () => rows(await supabase.from("rest_days").select("day")).map((r) => r.day),
  });
}

export function useLogs() {
  return useQuery({
    queryKey: ["logs"],
    queryFn: async () =>
      must(await supabase.from("workout_logs").select("*").order("completed_at", { ascending: false })),
  });
}

export function useSetLogs() {
  return useQuery({
    queryKey: ["set-logs"],
    queryFn: async () => must(await supabase.from("set_logs").select("*").order("created_at", { ascending: false })),
  });
}

export function useExercises() {
  return useQuery({
    queryKey: ["exercises"],
    queryFn: async () => must(await supabase.from("exercises").select("*").order("name")),
  });
}

export function useChallenges() {
  return useQuery({
    queryKey: ["challenges"],
    queryFn: async () => {
      const list = must(await supabase.from("challenges").select("*").order("start_date", { ascending: false }));
      const joined = rows(await supabase.from("challenge_participants").select("challenge_id"));
      return { list, joined: new Set(joined.map((j) => j.challenge_id)) };
    },
  });
}

export function useInvalidate() {
  const qc = useQueryClient();
  return (...keys: string[]) => Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: [k] })));
}

/**
 * Activate a plan. Reuses the existing enrollment (keeping completed sessions) and
 * schedules any sessions not yet on the calendar on the user's chosen weekdays.
 */
export async function activatePlan(opts: { userId: string; programId: string; workoutDays: number[]; startOn: string; unscheduled?: boolean }) {
  const { userId, programId } = opts;
  await supabase.from("enrollments").update({ is_active: false }).eq("user_id", userId);
  let enr = must(await supabase.from("enrollments").select("*").eq("user_id", userId).eq("program_id", programId).maybeSingle());
  if (enr) {
    must(await supabase.from("enrollments").update({ is_active: true }).eq("id", enr.id).select().single());
  } else {
    enr = must(await supabase.from("enrollments").insert({ user_id: userId, program_id: programId, started_on: opts.startOn, is_active: true }).select().single());
  }
  const sessions = rows(await supabase.from("program_sessions").select("id, week, position").eq("program_id", programId));
  sessions.sort(programOrder);
  const existing = rows(await supabase.from("scheduled_sessions").select("session_id, scheduled_date").eq("enrollment_id", enr!.id));
  const have = new Set(existing.map((e) => e.session_id));
  const missing = sessions.filter((s) => !have.has(s.id));
  if (missing.length) {
    const rest = new Set(rows(await supabase.from("rest_days").select("day")).map((r) => r.day));
    const taken = existing.map((e) => e.scheduled_date).filter(Boolean).sort() as string[];
    const last = taken.at(-1);
    const from = last && last >= opts.startOn ? fromISODate(last) : fromISODate(opts.startOn);
    if (last && last >= opts.startOn) from.setDate(from.getDate() + 1);
    const dates = opts.unscheduled ? [] : planDates(missing.length, from, opts.workoutDays, rest);
    must(await supabase.from("scheduled_sessions").insert(missing.map((s, i) => ({ user_id: userId, enrollment_id: enr!.id, session_id: s.id, scheduled_date: dates[i] ?? null }))));
  }
  return enr;
}

/** Copy a plan (with all weeks, workouts and exercises) into the user's own private plans. */
export async function duplicatePlan(programId: string, userId: string) {
  const p = must(await supabase.from("programs").select("*").eq("id", programId).single())!;
  const np = must(await supabase.from("programs").insert({ name: `${p.name} (copy)`, description: p.description, goals: p.goals, weeks: p.weeks, owner_id: userId, is_published: false }).select().single())!;
  const sessions = rows(await supabase.from("program_sessions").select("*, session_exercises(*)").eq("program_id", programId));
  for (const s of sessions) {
    const ns = must(await supabase.from("program_sessions").insert({ program_id: np.id, week: s.week, position: s.position, name: s.name, description: s.description, est_minutes: s.est_minutes }).select().single())!;
    if (s.session_exercises.length) {
      must(await supabase.from("session_exercises").insert(s.session_exercises.map((e) => ({ session_id: ns.id, exercise_id: e.exercise_id, position: e.position, sets: e.sets, reps: e.reps, hold_seconds: e.hold_seconds, rest_seconds: e.rest_seconds, notes: e.notes }))));
    }
  }
  return np;
}

/** When the user is following this plan, put a newly added workout in their Unscheduled list. */
export async function addToActiveSchedule(userId: string, programId: string, sessionId: string) {
  const enr = must(await supabase.from("enrollments").select("id").eq("user_id", userId).eq("program_id", programId).eq("is_active", true).maybeSingle());
  if (!enr) return false;
  must(await supabase.from("scheduled_sessions").insert({ user_id: userId, enrollment_id: enr.id, session_id: sessionId, scheduled_date: null }));
  return true;
}
