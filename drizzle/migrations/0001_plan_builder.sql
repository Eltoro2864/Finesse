
alter table public.programs add column owner_id uuid references public.profiles(id) on delete cascade, add column goals text not null default '';
alter table public.programs alter column owner_id set default auth.uid();
alter table public.exercises add column created_by uuid references public.profiles(id) on delete cascade;
alter table public.exercises alter column created_by set default auth.uid();
update public.exercises set created_by = null;
alter table public.scheduled_sessions alter column scheduled_date drop not null;
alter table public.workout_logs add column program_id uuid references public.programs(id) on delete set null;

create or replace function public.can_edit_program(_pid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.programs p where p.id = _pid and public.is_active(auth.uid())
    and (p.owner_id = auth.uid() or (p.owner_id is null and public.is_owner())))
$$;
create or replace function public.can_read_program(_pid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.programs p where p.id = _pid and public.is_active(auth.uid())
    and (p.is_published or p.owner_id = auth.uid() or (p.owner_id is null and public.is_owner())))
$$;

drop policy "owner writes programs" on public.programs;
drop policy "members read programs" on public.programs;
create policy "read plans" on public.programs for select to authenticated using (public.can_read_program(id));
create policy "create own plans" on public.programs for insert to authenticated
  with check (public.is_active(auth.uid()) and owner_id = auth.uid());
create policy "edit own plans" on public.programs for update to authenticated
  using (public.can_edit_program(id)) with check (owner_id = auth.uid() or (owner_id is null and public.is_owner()));
create policy "delete own plans" on public.programs for delete to authenticated using (public.can_edit_program(id));

create or replace function public.guard_publish()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_published and (tg_op = 'INSERT' or not old.is_published) and not public.is_owner() then
    raise exception 'Only the FINESSE owner can publish plans';
  end if;
  return new;
end $$;
create trigger guard_publish before insert or update on public.programs for each row execute function public.guard_publish();

drop policy "owner writes program_sessions" on public.program_sessions;
drop policy "members read sessions" on public.program_sessions;
create policy "read workouts" on public.program_sessions for select to authenticated using (public.can_read_program(program_id));
create policy "write workouts" on public.program_sessions for all to authenticated
  using (public.can_edit_program(program_id)) with check (public.can_edit_program(program_id));

drop policy "owner writes session_exercises" on public.session_exercises;
drop policy "members read session exercises" on public.session_exercises;
create policy "read workout exercises" on public.session_exercises for select to authenticated
  using (exists (select 1 from public.program_sessions s where s.id = session_id and public.can_read_program(s.program_id)));
create policy "write workout exercises" on public.session_exercises for all to authenticated
  using (exists (select 1 from public.program_sessions s where s.id = session_id and public.can_edit_program(s.program_id)))
  with check (exists (select 1 from public.program_sessions s where s.id = session_id and public.can_edit_program(s.program_id)));

drop policy "owner writes exercises" on public.exercises;
drop policy "members read exercises" on public.exercises;
create policy "read exercises" on public.exercises for select to authenticated
  using (public.is_active(auth.uid()) and (created_by is null or created_by = auth.uid()));
create policy "create exercises" on public.exercises for insert to authenticated
  with check (public.is_active(auth.uid()) and (created_by = auth.uid() or (created_by is null and public.is_owner())));
create policy "edit exercises" on public.exercises for update to authenticated
  using (public.is_active(auth.uid()) and (created_by = auth.uid() or (created_by is null and public.is_owner())))
  with check (created_by = auth.uid() or (created_by is null and public.is_owner()));
create policy "delete exercises" on public.exercises for delete to authenticated
  using (public.is_active(auth.uid()) and (created_by = auth.uid() or (created_by is null and public.is_owner())));
