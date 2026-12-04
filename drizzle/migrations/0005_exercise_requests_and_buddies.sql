CREATE TABLE public.exercise_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  category text NOT NULL DEFAULT 'full_body',
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 500),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);
CREATE INDEX exercise_requests_user_idx ON public.exercise_requests (user_id);
CREATE INDEX exercise_requests_status_idx ON public.exercise_requests (status);
GRANT SELECT, INSERT, DELETE ON public.exercise_requests TO authenticated;
GRANT ALL ON public.exercise_requests TO service_role;
ALTER TABLE public.exercise_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own or owner reads all" ON public.exercise_requests FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_owner());
CREATE POLICY "Active members request" ON public.exercise_requests FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND status = 'pending' AND public.is_active(auth.uid()));
CREATE POLICY "Withdraw own pending" ON public.exercise_requests FOR DELETE TO authenticated USING (user_id = auth.uid() AND status = 'pending');

CREATE OR REPLACE FUNCTION public.review_exercise_request(_id uuid, _approve boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.exercise_requests;
BEGIN
  IF NOT public.is_owner() THEN RAISE EXCEPTION 'Only the owner can review requests'; END IF;
  SELECT * INTO r FROM public.exercise_requests WHERE id = _id AND status = 'pending' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Request already reviewed'; END IF;
  IF _approve THEN
    INSERT INTO public.exercises (name, category, description, created_by) VALUES (r.name, r.category, r.notes, NULL);
  END IF;
  UPDATE public.exercise_requests SET status = CASE WHEN _approve THEN 'approved' ELSE 'declined' END, reviewed_at = now() WHERE id = _id;
END $$;
REVOKE EXECUTE ON FUNCTION public.review_exercise_request(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.review_exercise_request(uuid, boolean) TO authenticated;

CREATE TABLE public.buddies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL,
  addressee_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (requester_id <> addressee_id),
  UNIQUE (requester_id, addressee_id)
);
CREATE INDEX buddies_addressee_idx ON public.buddies (addressee_id);
GRANT SELECT, DELETE ON public.buddies TO authenticated;
GRANT ALL ON public.buddies TO service_role;
ALTER TABLE public.buddies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "See own buddy links" ON public.buddies FOR SELECT TO authenticated USING (auth.uid() IN (requester_id, addressee_id));
CREATE POLICY "Remove own buddy links" ON public.buddies FOR DELETE TO authenticated USING (auth.uid() IN (requester_id, addressee_id));

CREATE OR REPLACE FUNCTION public.send_buddy_request(_email text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target uuid;
BEGIN
  IF NOT public.is_active(auth.uid()) THEN RAISE EXCEPTION 'Your account is not active'; END IF;
  SELECT id INTO target FROM public.profiles WHERE lower(email) = lower(trim(_email)) AND status = 'active';
  IF target IS NULL OR target = auth.uid() THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM public.buddies WHERE requester_id = target AND addressee_id = auth.uid()) THEN
    UPDATE public.buddies SET status = 'accepted' WHERE requester_id = target AND addressee_id = auth.uid();
    RETURN;
  END IF;
  INSERT INTO public.buddies (requester_id, addressee_id) VALUES (auth.uid(), target) ON CONFLICT DO NOTHING;
END $$;

CREATE OR REPLACE FUNCTION public.accept_buddy_request(_id uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.buddies SET status = 'accepted' WHERE id = _id AND addressee_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.my_buddies() RETURNS TABLE (link_id uuid, status text, incoming boolean, display_name text, workouts_this_week integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT b.id, b.status, b.addressee_id = auth.uid(),
    coalesce(nullif(p.display_name, ''), 'FINESSE member'),
    CASE WHEN b.status = 'accepted' THEN (SELECT count(*)::int FROM public.workout_logs w WHERE w.user_id = p.id AND w.completed_at >= date_trunc('week', now())) ELSE 0 END
  FROM public.buddies b
  JOIN public.profiles p ON p.id = CASE WHEN b.requester_id = auth.uid() THEN b.addressee_id ELSE b.requester_id END
  WHERE auth.uid() IN (b.requester_id, b.addressee_id)
  ORDER BY b.status, p.display_name;
$$;
REVOKE EXECUTE ON FUNCTION public.send_buddy_request(text), public.accept_buddy_request(uuid), public.my_buddies() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.send_buddy_request(text), public.accept_buddy_request(uuid), public.my_buddies() TO authenticated;