ALTER TABLE public.profiles ALTER COLUMN status SET DEFAULT 'active';
CREATE OR REPLACE FUNCTION public.can_register(_email text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT true $$;
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE has_owner boolean; inv_id uuid; nm text := coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));
BEGIN
  PERFORM pg_advisory_xact_lock(780412);
  SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE role = 'owner') INTO has_owner;
  INSERT INTO public.profiles(id,email,display_name,status) VALUES(new.id,new.email,nm,'active');
  IF NOT has_owner THEN INSERT INTO public.user_roles(user_id,role) VALUES(new.id,'owner'); END IF;
  INSERT INTO public.user_roles(user_id,role) VALUES(new.id,'user');
  SELECT id INTO inv_id FROM public.invitations WHERE lower(email)=lower(new.email) AND status='pending' LIMIT 1;
  IF inv_id IS NOT NULL THEN UPDATE public.invitations SET status='accepted',accepted_at=now() WHERE id=inv_id; END IF;
  RETURN new;
END $$;
CREATE TABLE public.training_preferences (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 goal text NOT NULL CHECK(goal IN ('Strength','Muscle building','Endurance','Mobility')),
 experience text NOT NULL CHECK(experience IN ('Beginner','Intermediate','Advanced')),
 workout_days integer[] NOT NULL,
 equipment text[] NOT NULL,
 completed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_preferences TO authenticated;
GRANT ALL ON public.training_preferences TO service_role;
ALTER TABLE public.training_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own training preferences" ON public.training_preferences FOR ALL TO authenticated USING(user_id=auth.uid() AND public.is_active(auth.uid())) WITH CHECK(user_id=auth.uid() AND public.is_active(auth.uid()));
CREATE OR REPLACE FUNCTION public.save_training_preferences(_goal text,_experience text,_days integer[],_equipment text[]) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_active(auth.uid()) THEN RAISE EXCEPTION 'Active account required'; END IF;
 IF cardinality(_days) IS NULL OR cardinality(_days)<1 OR cardinality(_days)>7 OR EXISTS(SELECT 1 FROM unnest(_days) d WHERE d IS NULL OR d<0 OR d>6) OR cardinality(_days)<>(SELECT count(DISTINCT d) FROM unnest(_days) d) THEN RAISE EXCEPTION 'Choose valid training days'; END IF;
 IF cardinality(_equipment) IS NULL OR cardinality(_equipment)<1 OR EXISTS(SELECT 1 FROM unnest(_equipment) e WHERE e IS NULL OR e NOT IN ('Bodyweight','Dumbbells','Resistance bands','Full gym')) THEN RAISE EXCEPTION 'Choose available equipment'; END IF;
 INSERT INTO public.training_preferences(user_id,goal,experience,workout_days,equipment) VALUES(auth.uid(),_goal,_experience,_days,_equipment) ON CONFLICT(user_id) DO UPDATE SET goal=excluded.goal,experience=excluded.experience,workout_days=excluded.workout_days,equipment=excluded.equipment,completed_at=now();
 UPDATE public.profiles SET workout_days=_days WHERE id=auth.uid();
END $$;
REVOKE ALL ON FUNCTION public.save_training_preferences(text,text,integer[],text[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_training_preferences(text,text,integer[],text[]) TO authenticated,service_role;
ALTER POLICY "members read settings" ON public.app_settings USING(id=1 AND auth.uid() IS NOT NULL);