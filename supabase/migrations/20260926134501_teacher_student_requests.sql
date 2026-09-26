-- Teachers no longer write student identity data directly: adding a student or
-- changing their details becomes a request the admin approves. Memorization
-- progress (memorized_juz, last_recitation_juz, last_achievement) stays direct.

create type public.teacher_request_kind as enum ('create', 'update');

create table public.teacher_student_requests (
  id uuid primary key default gen_random_uuid(),
  kind public.teacher_request_kind not null,
  -- NULL for "create"; the student being changed for "update".
  student_id uuid references public.students (id) on delete cascade,
  requested_by uuid references public.profiles (id) on delete set null default auth.uid(),
  -- Proposed values keyed by students.* column name.
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object'
    and payload <> '{}'::jsonb
    and (payload - array[
      'national_id', 'full_name', 'birth_date', 'stage', 'sponsorship', 'halaqa_id',
      'guardian_name', 'guardian_national_id', 'guardian_relation', 'guardian_phone',
      'memorized_juz', 'last_recitation_juz', 'last_achievement'
    ]) = '{}'::jsonb
  ),
  status public.registration_status not null default 'pending',
  rejection_reason text check (rejection_reason is null or char_length(rejection_reason) <= 300),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind = 'create') = (student_id is null)),
  -- New students need an ID, a name and a halaqa; updates never change the ID.
  check (kind <> 'create' or (payload ? 'national_id' and payload ? 'full_name' and payload ? 'halaqa_id')),
  check (kind <> 'update' or not payload ? 'national_id')
);

-- One open request per student (updates) / per national ID (creations).
create unique index teacher_student_requests_one_pending_update
  on public.teacher_student_requests (student_id)
  where status = 'pending' and kind = 'update';
create unique index teacher_student_requests_one_pending_create
  on public.teacher_student_requests ((payload ->> 'national_id'))
  where status = 'pending' and kind = 'create';
create index teacher_student_requests_status_idx on public.teacher_student_requests (status, created_at);
create index teacher_student_requests_requested_by_idx on public.teacher_student_requests (requested_by);
create index teacher_student_requests_reviewed_by_idx on public.teacher_student_requests (reviewed_by);

create trigger teacher_student_requests_touch before update on public.teacher_student_requests
  for each row execute function private.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Students: teachers may only change progress columns directly
-- -----------------------------------------------------------------------------

drop policy "students: admin or halaqa teacher insert" on public.students;
create policy "students: admin insert"
  on public.students for insert to authenticated
  with check ((select private.is_admin()));

create or replace function private.guard_student_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Trusted server code (service role) and the admin write anything.
  if (select auth.uid()) is null or private.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    raise exception 'requires_approval' using errcode = '42501';
  end if;

  if new.national_id is distinct from old.national_id then
    raise exception 'national_id_locked' using errcode = '42501';
  end if;

  if (new.full_name, new.birth_date, new.stage, new.sponsorship, new.halaqa_id,
      new.guardian_name, new.guardian_national_id, new.guardian_relation, new.guardian_phone)
     is distinct from
     (old.full_name, old.birth_date, old.stage, old.sponsorship, old.halaqa_id,
      old.guardian_name, old.guardian_national_id, old.guardian_relation, old.guardian_phone) then
    raise exception 'requires_approval' using errcode = '42501';
  end if;

  new.profile_id := old.profile_id;
  new.created_by := old.created_by;
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Access to requests
-- -----------------------------------------------------------------------------

alter table public.teacher_student_requests enable row level security;
grant select, insert, update, delete on public.teacher_student_requests to authenticated, service_role;

-- A teacher may only target students and halaqat they run.
create or replace function private.teacher_can_request(
  p_kind public.teacher_request_kind,
  p_student_id uuid,
  p_payload jsonb
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.current_app_role() = 'teacher'
    and (
      not p_payload ? 'halaqa_id'
      or (p_payload ->> 'halaqa_id')::uuid in (select private.teacher_halaqa_ids())
    )
    and (
      p_kind = 'create'
      or exists (
        select 1 from public.students s
        where s.id = p_student_id and s.halaqa_id in (select private.teacher_halaqa_ids())
      )
    )
$$;

revoke execute on function private.teacher_can_request(public.teacher_request_kind, uuid, jsonb) from public, anon;
grant execute on function private.teacher_can_request(public.teacher_request_kind, uuid, jsonb)
  to authenticated, service_role;

create policy "teacher_student_requests: admin or requester read"
  on public.teacher_student_requests for select to authenticated
  using ((select private.is_admin()) or requested_by = (select auth.uid()));

create policy "teacher_student_requests: teacher opens"
  on public.teacher_student_requests for insert to authenticated
  with check (
    requested_by = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and private.teacher_can_request(kind, student_id, payload)
  );

create policy "teacher_student_requests: teacher updates own pending"
  on public.teacher_student_requests for update to authenticated
  using (requested_by = (select auth.uid()) and status = 'pending')
  with check (
    requested_by = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and private.teacher_can_request(kind, student_id, payload)
  );

create policy "teacher_student_requests: admin reviews"
  on public.teacher_student_requests for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "teacher_student_requests: requester cancels pending, admin deletes"
  on public.teacher_student_requests for delete to authenticated
  using ((select private.is_admin()) or (requested_by = (select auth.uid()) and status = 'pending'));

-- -----------------------------------------------------------------------------
-- Approval
-- -----------------------------------------------------------------------------

-- Applies a pending teacher request atomically and returns the student id.
-- security invoker: admin RLS authorizes; students CHECKs validate the values.
create or replace function public.approve_teacher_request(p_request_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_request public.teacher_student_requests;
  p jsonb;
  v_student_id uuid;
begin
  if not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_request from public.teacher_student_requests where id = p_request_id for update;
  if not found then
    raise exception 'request_not_found' using errcode = 'P0002';
  end if;
  if v_request.status <> 'pending' then
    raise exception 'request_not_pending' using errcode = 'P0001';
  end if;

  p := v_request.payload;

  if v_request.kind = 'create' then
    insert into public.students (
      national_id, full_name, birth_date, stage, sponsorship, halaqa_id,
      guardian_name, guardian_national_id, guardian_relation, guardian_phone,
      memorized_juz, last_recitation_juz, last_achievement, created_by
    )
    values (
      p ->> 'national_id',
      p ->> 'full_name',
      (p ->> 'birth_date')::date,
      (p ->> 'stage')::public.study_stage,
      coalesce((p ->> 'sponsorship')::public.sponsorship_status, 'none'),
      (p ->> 'halaqa_id')::uuid,
      p ->> 'guardian_name',
      p ->> 'guardian_national_id',
      p ->> 'guardian_relation',
      p ->> 'guardian_phone',
      coalesce((p ->> 'memorized_juz')::numeric, 0),
      (p ->> 'last_recitation_juz')::smallint,
      p ->> 'last_achievement',
      v_request.requested_by
    )
    returning id into v_student_id;
  else
    update public.students s set
      full_name = case when p ? 'full_name' then p ->> 'full_name' else s.full_name end,
      birth_date = case when p ? 'birth_date' then (p ->> 'birth_date')::date else s.birth_date end,
      stage = case when p ? 'stage' then (p ->> 'stage')::public.study_stage else s.stage end,
      sponsorship =
        case when p ? 'sponsorship' then (p ->> 'sponsorship')::public.sponsorship_status else s.sponsorship end,
      halaqa_id = case when p ? 'halaqa_id' then (p ->> 'halaqa_id')::uuid else s.halaqa_id end,
      guardian_name = case when p ? 'guardian_name' then p ->> 'guardian_name' else s.guardian_name end,
      guardian_national_id =
        case when p ? 'guardian_national_id' then p ->> 'guardian_national_id' else s.guardian_national_id end,
      guardian_relation = case when p ? 'guardian_relation' then p ->> 'guardian_relation' else s.guardian_relation end,
      guardian_phone = case when p ? 'guardian_phone' then p ->> 'guardian_phone' else s.guardian_phone end
    where s.id = v_request.student_id
    returning s.id into v_student_id;

    if v_student_id is null then
      raise exception 'student_not_found' using errcode = 'P0002';
    end if;
  end if;

  update public.teacher_student_requests
  set status = 'approved', reviewed_by = (select auth.uid()), reviewed_at = now()
  where id = p_request_id;

  return v_student_id;
end;
$$;

revoke execute on function public.approve_teacher_request(uuid) from public, anon;
grant execute on function public.approve_teacher_request(uuid) to authenticated;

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
    'pending_edits',
      (select count(*) from public.student_edit_requests where status = 'pending')
      + (select count(*) from public.teacher_student_requests where status = 'pending')
  );
end;
$$;
