-- Students propose changes to their own data; the admin reviews them.
-- `changes` holds only the edited columns, keyed by their students.* name.

create table public.student_edit_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  changes jsonb not null check (
    jsonb_typeof(changes) = 'object'
    and changes <> '{}'::jsonb
    and (changes - array[
      'full_name', 'birth_date', 'stage',
      'guardian_name', 'guardian_national_id', 'guardian_relation', 'guardian_phone'
    ]) = '{}'::jsonb
  ),
  status public.registration_status not null default 'pending',
  rejection_reason text check (rejection_reason is null or char_length(rejection_reason) <= 300),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A student has at most one open request; editing again updates it.
create unique index student_edit_requests_one_pending
  on public.student_edit_requests (student_id)
  where status = 'pending';
create index student_edit_requests_student_idx on public.student_edit_requests (student_id, created_at desc);
create index student_edit_requests_reviewed_by_idx on public.student_edit_requests (reviewed_by);

create trigger student_edit_requests_touch before update on public.student_edit_requests
  for each row execute function private.touch_updated_at();

create or replace function private.own_student_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.students where profile_id = (select auth.uid())
$$;

revoke execute on function private.own_student_id() from public, anon;
grant execute on function private.own_student_id() to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Access
-- -----------------------------------------------------------------------------

alter table public.student_edit_requests enable row level security;

grant select, insert, update, delete on public.student_edit_requests to authenticated, service_role;

create policy "student_edit_requests: admin or own read"
  on public.student_edit_requests for select to authenticated
  using ((select private.is_admin()) or student_id = (select private.own_student_id()));

create policy "student_edit_requests: student opens own"
  on public.student_edit_requests for insert to authenticated
  with check (
    student_id = (select private.own_student_id())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
  );

create policy "student_edit_requests: student updates own pending"
  on public.student_edit_requests for update to authenticated
  using (student_id = (select private.own_student_id()) and status = 'pending')
  with check (
    student_id = (select private.own_student_id())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
  );

create policy "student_edit_requests: admin reviews"
  on public.student_edit_requests for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "student_edit_requests: student cancels own pending, admin deletes"
  on public.student_edit_requests for delete to authenticated
  using (
    (select private.is_admin())
    or (student_id = (select private.own_student_id()) and status = 'pending')
  );

-- -----------------------------------------------------------------------------
-- RPCs
-- -----------------------------------------------------------------------------

-- Applies a pending request to the student row and closes it, atomically.
-- security invoker: admin RLS on students/student_edit_requests authorizes it,
-- and the students CHECK constraints validate the proposed values.
create or replace function public.approve_student_edit(p_request_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_request public.student_edit_requests;
  c jsonb;
begin
  if not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_request from public.student_edit_requests where id = p_request_id for update;
  if not found then
    raise exception 'request_not_found' using errcode = 'P0002';
  end if;
  if v_request.status <> 'pending' then
    raise exception 'request_not_pending' using errcode = 'P0001';
  end if;

  c := v_request.changes;
  update public.students s set
    full_name = case when c ? 'full_name' then c ->> 'full_name' else s.full_name end,
    birth_date = case when c ? 'birth_date' then (c ->> 'birth_date')::date else s.birth_date end,
    stage = case when c ? 'stage' then (c ->> 'stage')::public.study_stage else s.stage end,
    guardian_name = case when c ? 'guardian_name' then c ->> 'guardian_name' else s.guardian_name end,
    guardian_national_id =
      case when c ? 'guardian_national_id' then c ->> 'guardian_national_id' else s.guardian_national_id end,
    guardian_relation = case when c ? 'guardian_relation' then c ->> 'guardian_relation' else s.guardian_relation end,
    guardian_phone = case when c ? 'guardian_phone' then c ->> 'guardian_phone' else s.guardian_phone end
  where s.id = v_request.student_id;

  update public.student_edit_requests
  set status = 'approved', reviewed_by = (select auth.uid()), reviewed_at = now()
  where id = p_request_id;
end;
$$;

revoke execute on function public.approve_student_edit(uuid) from public, anon;
grant execute on function public.approve_student_edit(uuid) to authenticated;

create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'students', (select count(*) from public.students),
    'teachers', (select count(*) from public.teachers),
    'halaqat', (select count(*) from public.halaqat),
    'sponsored', (select count(*) from public.students where sponsorship = 'sponsored'),
    'candidates', (select count(*) from public.students where sponsorship = 'candidate'),
    'unassigned', (select count(*) from public.students where halaqa_id is null),
    'pending_registrations', (select count(*) from public.registration_requests where status = 'pending'),
    'pending_edits', (select count(*) from public.student_edit_requests where status = 'pending')
  );
end;
$$;
