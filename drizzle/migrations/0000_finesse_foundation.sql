
create type public.app_role as enum ('owner','user');
create type public.account_status as enum ('pending','active','deactivated');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  status public.account_status not null default 'pending',
  workout_days int[] not null default '{1,3,5}',
  notifications_enabled boolean not null default false,
  reminder_time time not null default '17:00',
  challenge_reminders boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
create unique index one_owner on public.user_roles (role) where role = 'owner';
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(auth.uid(), 'owner')
$$;
create or replace function public.is_active(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = _user_id and status = 'active')
$$;

create policy "own or owner reads profiles" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_owner());
create policy "own or owner updates profiles" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_owner()) with check (id = auth.uid() or public.is_owner());
create policy "read own roles" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.is_owner());

create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (new.status is distinct from old.status or new.email is distinct from old.email) then
    if not public.is_owner() then raise exception 'Only the owner can change account status'; end if;
    if public.has_role(old.id, 'owner') and new.status <> 'active' then raise exception 'The owner account cannot be deactivated'; end if;
  end if;
  return new;
end $$;
create trigger protect_profile_fields before update on public.profiles
  for each row execute function public.protect_profile_fields();

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  note text,
  status text not null default 'pending' check (status in ('pending','accepted','revoked')),
  invited_by uuid,
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);
create unique index invitations_email_pending on public.invitations (lower(email)) where status = 'pending';
grant select, insert, update, delete on public.invitations to authenticated;
grant all on public.invitations to service_role;
alter table public.invitations enable row level security;
create policy "owner manages invitations" on public.invitations for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

create table public.app_settings (
  id int primary key default 1 check (id = 1),
  allow_access_requests boolean not null default true,
  welcome_message text not null default 'Train with intention. Progress with consistency.',
  updated_at timestamptz not null default now()
);
insert into public.app_settings (id) values (1);
grant select, update on public.app_settings to authenticated;
grant all on public.app_settings to service_role;
alter table public.app_settings enable row level security;
create policy "members read settings" on public.app_settings for select to authenticated using (true);
create policy "owner updates settings" on public.app_settings for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

-- Pre-signup check (no data leaked beyond yes/no)
create or replace function public.can_register(_email text)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.user_roles where role = 'owner')
    or exists (select 1 from public.invitations where lower(email) = lower(_email) and status = 'pending')
    or (select allow_access_requests from public.app_settings where id = 1)
$$;
grant execute on function public.can_register(text) to anon, authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  has_owner boolean;
  inv_id uuid;
  allow_req boolean;
  nm text := coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));
begin
  perform pg_advisory_xact_lock(780412);
  select exists (select 1 from public.user_roles where role = 'owner') into has_owner;
  if not has_owner then
    insert into public.profiles (id, email, display_name, status) values (new.id, new.email, nm, 'active');
    insert into public.user_roles (user_id, role) values (new.id, 'owner'), (new.id, 'user');
    return new;
  end if;
  select id into inv_id from public.invitations where lower(email) = lower(new.email) and status = 'pending' limit 1;
  if inv_id is not null then
    insert into public.profiles (id, email, display_name, status) values (new.id, new.email, nm, 'active');
    update public.invitations set status = 'accepted', accepted_at = now() where id = inv_id;
  else
    select allow_access_requests into allow_req from public.app_settings where id = 1;
    if not coalesce(allow_req, false) then
      raise exception 'FINESSE is invite-only. Ask the owner for an invitation.';
    end if;
    insert into public.profiles (id, email, display_name, status) values (new.id, new.email, nm, 'pending');
  end if;
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- CONTENT
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('arms','core','upper_body','lower_body','full_body')),
  description text not null default '',
  instructions text[] not null default '{}',
  equipment text not null default 'None',
  form_tips text[] not null default '{}',
  easier_variation text,
  safety_notes text,
  default_sets int not null default 3,
  default_reps int,
  default_hold_seconds int,
  created_at timestamptz not null default now()
);
create table public.programs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  weeks int not null default 6,
  is_published boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.program_sessions (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  week int not null default 1,
  position int not null default 1,
  name text not null,
  description text not null default '',
  est_minutes int not null default 30
);
create table public.session_exercises (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.program_sessions(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  position int not null default 1,
  sets int not null default 3,
  reps int,
  hold_seconds int,
  rest_seconds int not null default 60,
  notes text
);
create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  goal_type text not null default 'workouts' check (goal_type in ('workouts','reps','holds')),
  exercise_id uuid references public.exercises(id) on delete set null,
  target int not null default 3,
  start_date date not null default current_date,
  end_date date not null default current_date + 6,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

do $$ declare t text; begin
  foreach t in array array['exercises','programs','program_sessions','session_exercises','challenges'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner writes %1$s" on public.%1$I for all to authenticated using (public.is_owner()) with check (public.is_owner())', t);
  end loop;
end $$;
create policy "members read exercises" on public.exercises for select to authenticated using (public.is_active(auth.uid()));
create policy "members read programs" on public.programs for select to authenticated using (public.is_active(auth.uid()) and is_published);
create policy "members read sessions" on public.program_sessions for select to authenticated
  using (public.is_active(auth.uid()) and exists (select 1 from public.programs p where p.id = program_id and p.is_published));
create policy "members read session exercises" on public.session_exercises for select to authenticated
  using (public.is_active(auth.uid()) and exists (select 1 from public.program_sessions s join public.programs p on p.id = s.program_id where s.id = session_id and p.is_published));
create policy "members read challenges" on public.challenges for select to authenticated using (public.is_active(auth.uid()) and is_active);

-- PERSONAL
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  program_id uuid not null references public.programs(id) on delete cascade,
  started_on date not null default current_date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, program_id)
);
create table public.scheduled_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  session_id uuid not null references public.program_sessions(id) on delete cascade,
  scheduled_date date not null,
  status text not null default 'scheduled' check (status in ('scheduled','completed','skipped'))
);
create table public.rest_days (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
create table public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_id uuid references public.program_sessions(id) on delete set null,
  scheduled_session_id uuid references public.scheduled_sessions(id) on delete set null,
  session_name text not null,
  started_at timestamptz not null,
  completed_at timestamptz not null default now(),
  duration_seconds int not null default 0,
  sets_completed int not null default 0,
  sets_total int not null default 0,
  skipped_exercises int not null default 0
);
create table public.set_logs (
  id uuid primary key default gen_random_uuid(),
  log_id uuid not null references public.workout_logs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  exercise_id uuid references public.exercises(id) on delete set null,
  exercise_name text not null,
  set_number int not null,
  reps int,
  hold_seconds int,
  created_at timestamptz not null default now()
);
create table public.challenge_participants (
  user_id uuid not null references public.profiles(id) on delete cascade,
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (user_id, challenge_id)
);
do $$ declare t text; begin
  foreach t in array array['enrollments','scheduled_sessions','rest_days','workout_logs','set_logs','challenge_participants'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own data %1$s" on public.%1$I for all to authenticated using (user_id = auth.uid() and public.is_active(auth.uid())) with check (user_id = auth.uid() and public.is_active(auth.uid()))', t);
  end loop;
end $$;
create index on public.scheduled_sessions (user_id, scheduled_date);
create index on public.workout_logs (user_id, completed_at);

-- SAMPLE CONTENT
insert into public.exercises (name, category, description, instructions, equipment, form_tips, easier_variation, safety_notes, default_sets, default_reps, default_hold_seconds) values
('Push-up','upper_body','A foundational pressing movement for chest, shoulders and triceps.','{"Place hands slightly wider than shoulders.","Brace your core so your body forms a straight line.","Lower your chest until it is just above the floor.","Press back up to full arm extension."}','None','{"Keep elbows at roughly 45 degrees","Do not let hips sag"}','Incline push-up with hands on a bench or wall','Stop if you feel sharp wrist or shoulder pain.',3,10,null),
('Incline Push-up','upper_body','A scaled push-up that builds pressing strength.','{"Place hands on a sturdy bench or counter.","Walk feet back until your body is straight.","Lower chest to the edge, then press away."}','Bench or counter','{"The higher the surface, the easier it is"}','Wall push-up','Use a stable surface that will not slide.',3,12,null),
('Pike Push-up','upper_body','A shoulder-focused press from an inverted V position.','{"Start in a downward-dog shape with hips high.","Bend elbows to lower the top of your head toward the floor.","Press back up."}','None','{"Keep hips stacked high","Move slowly"}','Reduce the depth','Avoid if you have neck discomfort.',3,8,null),
('Bench Dip','arms','Triceps exercise using a bench or chair.','{"Sit on the edge of a bench, hands beside hips.","Slide forward and bend elbows to about 90 degrees.","Press back up."}','Bench or chair','{"Keep shoulders down away from ears","Keep back close to the bench"}','Bend knees and keep feet closer','Do not lower past comfortable shoulder range.',3,10,null),
('Diamond Push-up','arms','A close-grip push-up emphasising the triceps.','{"Form a diamond shape with thumbs and index fingers.","Lower chest toward your hands.","Press back up."}','None','{"Keep elbows close to your sides"}','Perform on knees or an incline','Stop if wrists hurt.',3,8,null),
('Plank','core','An isometric hold that builds core stability.','{"Place forearms on the floor under shoulders.","Extend legs and lift hips into a straight line.","Breathe steadily and hold."}','None','{"Squeeze glutes","Do not hold your breath"}','Plank from knees','Stop if your lower back aches.',3,null,30),
('Side Plank','core','A lateral hold for obliques and hip stability.','{"Lie on your side with forearm under shoulder.","Lift hips so your body forms a straight line.","Hold, then switch sides."}','None','{"Stack hips vertically"}','Bend the bottom knee','Keep shoulder over elbow.',2,null,20),
('Dead Bug','core','A controlled anti-extension core exercise.','{"Lie on your back, arms up, knees at 90 degrees.","Lower opposite arm and leg slowly.","Return and switch sides."}','None','{"Keep lower back pressed to the floor"}','Move only the legs','Move slowly and with control.',3,10,null),
('Hollow Hold','core','A gymnastics-style hold for full core tension.','{"Lie on your back and press lower back down.","Lift shoulders and legs slightly off the floor.","Hold the shape."}','None','{"Lower back stays down"}','Bend knees and keep arms by your sides','Stop if your back arches.',3,null,20),
('Bodyweight Squat','lower_body','A fundamental lower-body movement.','{"Stand with feet shoulder-width apart.","Sit hips back and down as if into a chair.","Drive through your heels to stand."}','None','{"Knees track over toes","Chest stays tall"}','Squat to a chair','Only go as deep as is comfortable.',3,15,null),
('Reverse Lunge','lower_body','A single-leg exercise for strength and balance.','{"Step one foot back.","Lower until both knees are near 90 degrees.","Push through the front foot to return."}','None','{"Keep torso upright"}','Hold a wall for balance','Keep the front knee stable.',3,10,null),
('Glute Bridge','lower_body','Strengthens glutes and hamstrings.','{"Lie on your back with knees bent.","Drive hips up until body is straight from knees to shoulders.","Lower with control."}','None','{"Squeeze glutes at the top","Do not over-arch"}','Reduce range of motion','Keep movement pain-free.',3,12,null),
('Wall Sit','lower_body','An isometric hold for the thighs.','{"Lean your back against a wall.","Slide down until knees are near 90 degrees.","Hold."}','Wall','{"Knees above ankles"}','Sit higher on the wall','Stand up if knees hurt.',3,null,30),
('Calf Raise','lower_body','Builds lower-leg strength.','{"Stand tall, hold a wall for balance.","Rise onto the balls of your feet.","Lower slowly."}','None','{"Pause at the top"}','Use both hands on a wall','Move slowly.',3,15,null),
('Mountain Climber','full_body','A dynamic, plank-based conditioning move.','{"Start in a high plank.","Drive one knee toward your chest.","Switch legs at a steady pace."}','None','{"Keep hips level"}','Step the feet slowly','Control the pace.',3,20,null),
('Burpee','full_body','A full-body conditioning exercise.','{"Squat and place hands on the floor.","Step or jump feet back to a plank.","Return feet forward and stand or jump."}','None','{"Land softly"}','Step back instead of jumping','Rest when needed; quality over speed.',3,8,null),
('Bird Dog','full_body','A stability exercise for core and back.','{"Start on hands and knees.","Extend opposite arm and leg.","Hold briefly, return and switch."}','None','{"Keep hips square"}','Extend only the leg','Move slowly.',3,10,null),
('Superman Hold','full_body','Strengthens the back and posterior chain.','{"Lie face down with arms extended.","Lift arms, chest and legs slightly.","Hold."}','None','{"Keep neck neutral"}','Lift arms only','Avoid if you have back pain.',3,null,20);

do $$
declare pid uuid; sid uuid; w int; ex record;
begin
  insert into public.programs (name, description, weeks, is_published, is_sample)
  values ('Foundations (Sample)', 'Sample content: a six-week bodyweight program with three sessions per week. Replace or edit it from the owner dashboard.', 6, true, true)
  returning id into pid;
  for w in 1..6 loop
    insert into public.program_sessions (program_id, week, position, name, description, est_minutes)
    values (pid, w, 1, 'Upper Strength', 'Pressing strength and arm endurance.', 30) returning id into sid;
    insert into public.session_exercises (session_id, exercise_id, position, sets, reps, hold_seconds, rest_seconds)
    select sid, e.id, x.pos, 3, case when x.hold then null else x.base + w end, case when x.hold then 20 + w*5 end, 60
    from (values ('Push-up',1,6,false),('Pike Push-up',2,4,false),('Bench Dip',3,6,false),('Plank',4,0,true)) x(nm,pos,base,hold)
    join public.exercises e on e.name = x.nm;

    insert into public.program_sessions (program_id, week, position, name, description, est_minutes)
    values (pid, w, 2, 'Lower & Core', 'Leg strength and trunk stability.', 30) returning id into sid;
    insert into public.session_exercises (session_id, exercise_id, position, sets, reps, hold_seconds, rest_seconds)
    select sid, e.id, x.pos, 3, case when x.hold then null else x.base + w end, case when x.hold then 15 + w*5 end, 60
    from (values ('Bodyweight Squat',1,10,false),('Reverse Lunge',2,6,false),('Glute Bridge',3,8,false),('Dead Bug',4,6,false),('Side Plank',5,0,true)) x(nm,pos,base,hold)
    join public.exercises e on e.name = x.nm;

    insert into public.program_sessions (program_id, week, position, name, description, est_minutes)
    values (pid, w, 3, 'Full Body', 'Conditioning and coordination.', 25) returning id into sid;
    insert into public.session_exercises (session_id, exercise_id, position, sets, reps, hold_seconds, rest_seconds)
    select sid, e.id, x.pos, 3, case when x.hold then null else x.base + w end, case when x.hold then 15 + w*5 end, 45
    from (values ('Mountain Climber',1,14,false),('Burpee',2,4,false),('Bird Dog',3,6,false),('Hollow Hold',4,0,true)) x(nm,pos,base,hold)
    join public.exercises e on e.name = x.nm;
  end loop;
end $$;

insert into public.challenges (title, description, goal_type, target, start_date, end_date)
values ('Consistency Week (Sample)', 'Complete three workouts this week. Rest days count too — stay pain-free.', 'workouts', 3, date_trunc('week', current_date)::date, (date_trunc('week', current_date)::date + 6));
insert into public.challenges (title, description, goal_type, exercise_id, target, start_date, end_date)
select 'Plank Builder (Sample)', 'Accumulate 5 minutes of quality plank holds over the week. Good form first.', 'holds', id, 300, date_trunc('week', current_date)::date, (date_trunc('week', current_date)::date + 6)
from public.exercises where name = 'Plank';
