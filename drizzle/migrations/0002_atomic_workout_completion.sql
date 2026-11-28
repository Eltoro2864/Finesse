CREATE OR REPLACE FUNCTION public.finish_workout(_id uuid, _session_id uuid, _scheduled_id uuid, _started_at timestamptz, _duration_seconds integer, _sets jsonb)
RETURNS public.workout_logs
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  sess public.program_sessions;
  result public.workout_logs;
  item jsonb;
  se public.session_exercises;
  total integer;
  completed integer;
  skipped integer;
BEGIN
  IF uid IS NULL OR NOT public.is_active(uid) THEN RAISE EXCEPTION 'Active membership required'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(_id::text, 0));
  SELECT * INTO result FROM public.workout_logs WHERE id = _id AND user_id = uid;
  IF FOUND THEN RETURN result; END IF;
  SELECT * INTO sess FROM public.program_sessions WHERE id = _session_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Workout not available'; END IF;
  IF _scheduled_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.scheduled_sessions WHERE id = _scheduled_id AND user_id = uid AND session_id = _session_id) THEN RAISE EXCEPTION 'Scheduled workout not available'; END IF;
  IF jsonb_typeof(_sets) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid sets'; END IF;
  completed := jsonb_array_length(_sets);
  IF completed < 1 THEN RAISE EXCEPTION 'Complete at least one set'; END IF;
  IF _started_at IS NULL OR _started_at > now() OR _duration_seconds IS NULL OR _duration_seconds < 0 THEN RAISE EXCEPTION 'Invalid workout time'; END IF;
  SELECT coalesce(sum(sets), 0) INTO total FROM public.session_exercises WHERE session_id = _session_id;
  FOR item IN SELECT value FROM jsonb_array_elements(_sets) LOOP
    SELECT * INTO se FROM public.session_exercises WHERE id = (item->>'session_exercise_id')::uuid AND session_id = _session_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Exercise not in workout'; END IF;
    IF (item->>'set_number')::integer IS NULL OR (item->>'set_number')::integer < 1 OR (item->>'set_number')::integer > se.sets THEN RAISE EXCEPTION 'Invalid set number'; END IF;
    IF ((item->>'reps')::integer IS NULL) = ((item->>'hold_seconds')::integer IS NULL) OR coalesce((item->>'reps')::integer, (item->>'hold_seconds')::integer) < 0 THEN RAISE EXCEPTION 'Invalid set result'; END IF;
    IF (se.hold_seconds IS NOT NULL) <> ((item->>'hold_seconds')::integer IS NOT NULL) THEN RAISE EXCEPTION 'Invalid exercise result'; END IF;
  END LOOP;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(_sets) AS x GROUP BY x->>'session_exercise_id', x->>'set_number' HAVING count(*) > 1) THEN RAISE EXCEPTION 'Duplicate set'; END IF;
  SELECT count(*) INTO skipped FROM public.session_exercises e WHERE e.session_id = _session_id AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(_sets) x WHERE (x->>'session_exercise_id')::uuid = e.id);
  INSERT INTO public.workout_logs(id, user_id, session_id, program_id, scheduled_session_id, session_name, started_at, duration_seconds, sets_completed, sets_total, skipped_exercises)
  VALUES (_id, uid, sess.id, sess.program_id, _scheduled_id, sess.name, _started_at, _duration_seconds, completed, total, skipped) RETURNING * INTO result;
  INSERT INTO public.set_logs(log_id, user_id, exercise_id, exercise_name, set_number, reps, hold_seconds)
  SELECT _id, uid, e.exercise_id, ex.name, (x->>'set_number')::integer, (x->>'reps')::integer, (x->>'hold_seconds')::integer
  FROM jsonb_array_elements(_sets) x JOIN public.session_exercises e ON e.id = (x->>'session_exercise_id')::uuid JOIN public.exercises ex ON ex.id = e.exercise_id;
  IF _scheduled_id IS NOT NULL THEN UPDATE public.scheduled_sessions SET status = 'completed' WHERE id = _scheduled_id AND user_id = uid; END IF;
  RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.finish_workout(uuid, uuid, uuid, timestamptz, integer, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finish_workout(uuid, uuid, uuid, timestamptz, integer, jsonb) TO authenticated, service_role;