-- =============================================================================
-- Supervisors and tajweed courses (دورات الأحكام)
--
-- * A supervisor is a staff account following the students of their study
--   stages across every halaqa. Read-only everywhere.
-- * A tajweed course is run by the admin: name, level, place, weekly days and
--   times between two dates, assigned teachers and enrolled students.
--   Assigned teachers take attendance directly; changing the course details or
--   removing a student is a request the admin approves.
-- =============================================================================

create type public.tajweed_level as enum ('beginner', 'intermediate', 'advanced');
create type public.attendance_status as enum ('present', 'absent', 'excused');
create type public.tajweed_request_kind as enum ('update_course', 'remove_student');

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------

create table public.supervisors (
  id uuid primary key references public.profiles (id) on delete cascade,
  phone text check (phone is null or phone ~ '^\+?[0-9]{7,15}$'),
  -- Study stages followed; drop-outs are not a stage anyone supervises.
  stages public.study_stage[] not null
    check (cardinality(stages) between 1 and 3 and not ('dropped_out' = any (stages))),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.tajweed_courses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  level public.tajweed_level not null default 'beginner',
  location text not null check (char_length(btrim(location)) between 2 and 120),
  -- Weekdays the course meets, 0 = Sunday … 6 = Saturday (JS getDay / Postgres dow).
  days smallint[] not null
    check (cardinality(days) between 1 and 7 and days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  start_time time not null,
  end_time time not null,
  start_date date not null,
  end_date date not null,
  notes text check (notes is null or char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time),
  check (end_date >= start_date)
);

create unique index tajweed_courses_name_unique on public.tajweed_courses (lower(btrim(name)));

create trigger tajweed_courses_touch before update on public.tajweed_courses
  for each row execute function private.touch_updated_at();

create table public.tajweed_course_teachers (
  course_id uuid not null references public.tajweed_courses (id) on delete cascade,
  teacher_id uuid not null references public.teachers (id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (course_id, teacher_id)
);

create index tajweed_course_teachers_teacher_idx on public.tajweed_course_teachers (teacher_id);

create table public.tajweed_enrollments (
  course_id uuid not null references public.tajweed_courses (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  enrolled_by uuid default auth.uid() references public.profiles (id) on delete set null,
  enrolled_at timestamptz not null default now(),
  primary key (course_id, student_id)
);

create index tajweed_enrollments_student_idx on public.tajweed_enrollments (student_id);
create index tajweed_enrollments_enrolled_by_idx on public.tajweed_enrollments (enrolled_by);

create table public.tajweed_attendance (
  course_id uuid not null,
  student_id uuid not null,
  session_date date not null,
  status public.attendance_status not null,
  recorded_by uuid default auth.uid() references public.profiles (id) on delete set null,
  recorded_at timestamptz not null default now(),
  primary key (course_id, student_id, session_date),
  -- Only enrolled students have attendance; leaving the course drops it.
  foreign key (course_id, student_id)
    references public.tajweed_enrollments (course_id, student_id) on delete cascade
);

create index tajweed_attendance_session_idx on public.tajweed_attendance (course_id, session_date);
create index tajweed_attendance_recorded_by_idx on public.tajweed_attendance (recorded_by);

create table public.tajweed_course_requests (
  id uuid primary key default gen_random_uuid(),
  kind public.tajweed_request_kind not null,
  course_id uuid not null references public.tajweed_courses (id) on delete cascade,
  -- The student to remove (remove_student only).
  student_id uuid references public.students (id) on delete cascade,
  requested_by uuid default auth.uid() references public.profiles (id) on delete set null,
  -- Proposed course values keyed by tajweed_courses.* column (update_course only).
  payload jsonb not null default '{}'::jsonb check (
    jsonb_typeof(payload) = 'object'
    and (payload - array['location', 'days', 'start_time', 'end_time', 'start_date', 'end_date', 'notes'])
      = '{}'::jsonb
  ),
  -- The teacher's explanation, shown to the admin.
  reason text check (reason is null or char_length(reason) <= 300),
  status public.registration_status not null default 'pending',
  rejection_reason text check (rejection_reason is null or char_length(rejection_reason) <= 300),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind = 'remove_student') = (student_id is not null)),
  check (kind <> 'update_course' or payload <> '{}'::jsonb),
  check (kind <> 'remove_student' or payload = '{}'::jsonb)
);

create unique index tajweed_course_requests_one_pending_update
  on public.tajweed_course_requests (course_id)
  where status = 'pending' and kind = 'update_course';
create unique index tajweed_course_requests_one_pending_removal
  on public.tajweed_course_requests (course_id, student_id)
  where status = 'pending' and kind = 'remove_student';
create index tajweed_course_requests_status_idx on public.tajweed_course_requests (status, created_at);
create index tajweed_course_requests_student_idx on public.tajweed_course_requests (student_id);
create index tajweed_course_requests_requested_by_idx on public.tajweed_course_requests (requested_by);
create index tajweed_course_requests_reviewed_by_idx on public.tajweed_course_requests (reviewed_by);

create trigger tajweed_course_requests_touch before update on public.tajweed_course_requests
  for each row execute function private.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Helper functions
-- -----------------------------------------------------------------------------

create or replace function private.is_supervisor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_app_role() = 'supervisor', false)
$$;

-- Stages the signed-in supervisor follows; empty for everyone else and for
-- deactivated supervisors.
create or replace function private.supervisor_stages()
returns public.study_stage[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select s.stages from public.supervisors s where s.id = (select auth.uid()) and s.is_active),
    '{}'::public.study_stage[]
  )
$$;

create or replace function private.supervisor_student_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.students where stage = any (private.supervisor_stages())
$$;

-- Courses with at least one student from the supervisor's stages.
create or replace function private.supervisor_tajweed_course_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select distinct e.course_id
  from public.tajweed_enrollments e
  join public.students s on s.id = e.student_id
  where s.stage = any (private.supervisor_stages())
$$;

create or replace function private.teacher_tajweed_course_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select course_id from public.tajweed_course_teachers where teacher_id = (select auth.uid())
$$;

-- A teacher may only target courses they run and students enrolled in them.
create or replace function private.teacher_can_request_tajweed(
  p_kind public.tajweed_request_kind,
  p_course_id uuid,
  p_student_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.current_app_role() = 'teacher'
    and p_course_id in (select private.teacher_tajweed_course_ids())
    and (
      p_kind = 'update_course'
      or exists (
        select 1 from public.tajweed_enrollments e
        where e.course_id = p_course_id and e.student_id = p_student_id
      )
    )
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

alter table public.supervisors enable row level security;
alter table public.tajweed_courses enable row level security;
alter table public.tajweed_course_teachers enable row level security;
alter table public.tajweed_enrollments enable row level security;
alter table public.tajweed_attendance enable row level security;
alter table public.tajweed_course_requests enable row level security;

revoke all on
  public.supervisors, public.tajweed_courses, public.tajweed_course_teachers,
  public.tajweed_enrollments, public.tajweed_attendance, public.tajweed_course_requests
from anon;
grant select, insert, update, delete on
  public.supervisors, public.tajweed_courses, public.tajweed_course_teachers,
  public.tajweed_enrollments, public.tajweed_attendance, public.tajweed_course_requests
to authenticated, service_role;

-- supervisors
create policy "supervisors: admin all, self read"
  on public.supervisors for select to authenticated
  using ((select private.is_admin()) or id = (select auth.uid()));
create policy "supervisors: admin write"
  on public.supervisors for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- Supervisors read the center's structure and the students of their stages.
create policy "students: supervisor reads own stages"
  on public.students for select to authenticated
  using (stage in (select unnest(private.supervisor_stages())));
create policy "halaqat: supervisor read"
  on public.halaqat for select to authenticated
  using ((select private.is_supervisor()));
create policy "halaqa_teachers: supervisor read"
  on public.halaqa_teachers for select to authenticated
  using ((select private.is_supervisor()));
create policy "teachers: supervisor read"
  on public.teachers for select to authenticated
  using ((select private.is_supervisor()));
create policy "profiles: supervisor reads teachers"
  on public.profiles for select to authenticated
  using (role = 'teacher' and (select private.is_supervisor()));

-- tajweed_courses
create policy "tajweed_courses: admin, assigned teachers, supervisors of enrolled stages read"
  on public.tajweed_courses for select to authenticated
  using (
    (select private.is_admin())
    or id in (select private.teacher_tajweed_course_ids())
    or id in (select private.supervisor_tajweed_course_ids())
  );
create policy "tajweed_courses: admin insert"
  on public.tajweed_courses for insert to authenticated
  with check ((select private.is_admin()));
create policy "tajweed_courses: admin update"
  on public.tajweed_courses for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy "tajweed_courses: admin delete"
  on public.tajweed_courses for delete to authenticated
  using ((select private.is_admin()));

-- tajweed_course_teachers
create policy "tajweed_course_teachers: read with the course"
  on public.tajweed_course_teachers for select to authenticated
  using (
    (select private.is_admin())
    or course_id in (select private.teacher_tajweed_course_ids())
    or course_id in (select private.supervisor_tajweed_course_ids())
  );
create policy "tajweed_course_teachers: admin insert"
  on public.tajweed_course_teachers for insert to authenticated
  with check ((select private.is_admin()));
create policy "tajweed_course_teachers: admin delete"
  on public.tajweed_course_teachers for delete to authenticated
  using ((select private.is_admin()));

-- tajweed_enrollments
create policy "tajweed_enrollments: admin, course teachers, stage supervisors read"
  on public.tajweed_enrollments for select to authenticated
  using (
    (select private.is_admin())
    or course_id in (select private.teacher_tajweed_course_ids())
    or student_id in (select private.supervisor_student_ids())
  );
create policy "tajweed_enrollments: admin insert"
  on public.tajweed_enrollments for insert to authenticated
  with check ((select private.is_admin()));
create policy "tajweed_enrollments: admin delete"
  on public.tajweed_enrollments for delete to authenticated
  using ((select private.is_admin()));

-- tajweed_attendance
create policy "tajweed_attendance: admin, course teachers, stage supervisors read"
  on public.tajweed_attendance for select to authenticated
  using (
    (select private.is_admin())
    or course_id in (select private.teacher_tajweed_course_ids())
    or student_id in (select private.supervisor_student_ids())
  );
create policy "tajweed_attendance: admin or course teacher insert"
  on public.tajweed_attendance for insert to authenticated
  with check (
    (select private.is_admin())
    or course_id in (select private.teacher_tajweed_course_ids())
  );
create policy "tajweed_attendance: admin or course teacher update"
  on public.tajweed_attendance for update to authenticated
  using (
    (select private.is_admin())
    or course_id in (select private.teacher_tajweed_course_ids())
  )
  with check (
    (select private.is_admin())
    or course_id in (select private.teacher_tajweed_course_ids())
  );
create policy "tajweed_attendance: admin delete"
  on public.tajweed_attendance for delete to authenticated
  using ((select private.is_admin()));

-- tajweed_course_requests
create policy "tajweed_course_requests: admin or requester read"
  on public.tajweed_course_requests for select to authenticated
  using ((select private.is_admin()) or requested_by = (select auth.uid()));
create policy "tajweed_course_requests: teacher opens"
  on public.tajweed_course_requests for insert to authenticated
  with check (
    requested_by = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and private.teacher_can_request_tajweed(kind, course_id, student_id)
  );
create policy "tajweed_course_requests: teacher updates own pending"
  on public.tajweed_course_requests for update to authenticated
  using (requested_by = (select auth.uid()) and status = 'pending')
  with check (
    requested_by = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and private.teacher_can_request_tajweed(kind, course_id, student_id)
  );
create policy "tajweed_course_requests: admin reviews"
  on public.tajweed_course_requests for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy "tajweed_course_requests: requester cancels pending, admin deletes"
  on public.tajweed_course_requests for delete to authenticated
  using ((select private.is_admin()) or (requested_by = (select auth.uid()) and status = 'pending'));

-- -----------------------------------------------------------------------------
-- Read models
-- -----------------------------------------------------------------------------

create view public.supervisor_overview
with (security_invoker = true) as
select
  s.id,
  p.national_id,
  p.full_name,
  s.phone,
  s.stages,
  s.is_active,
  s.created_at
from public.supervisors s
join public.profiles p on p.id = s.id;

-- student_count follows the caller's RLS: a supervisor counts their stages only.
create view public.tajweed_course_overview
with (security_invoker = true) as
select
  c.id,
  c.name,
  c.level,
  c.location,
  c.days,
  c.start_time,
  c.end_time,
  c.start_date,
  c.end_date,
  c.notes,
  c.created_at,
  (select count(*) from public.tajweed_enrollments e where e.course_id = c.id)::int as student_count,
  coalesce(
    (
      select jsonb_agg(jsonb_build_object('id', p.id, 'full_name', p.full_name) order by p.full_name)
      from public.tajweed_course_teachers ct
      join public.profiles p on p.id = ct.teacher_id
      where ct.course_id = c.id
    ),
    '[]'::jsonb
  ) as teachers
from public.tajweed_courses c;

revoke all on public.supervisor_overview, public.tajweed_course_overview from anon;
grant select on public.supervisor_overview, public.tajweed_course_overview to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- RPCs
-- -----------------------------------------------------------------------------

-- Creates or updates a course and replaces its teachers in one transaction.
create or replace function public.save_tajweed_course(
  p_name text,
  p_level public.tajweed_level,
  p_location text,
  p_days smallint[],
  p_start_time time,
  p_end_time time,
  p_start_date date,
  p_end_date date,
  p_notes text,
  p_teacher_ids uuid[],
  p_id uuid default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
  v_days smallint[] := array(select distinct d from unnest(p_days) as d order by d);
begin
  if not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_id is null then
    insert into public.tajweed_courses
      (name, level, location, days, start_time, end_time, start_date, end_date, notes)
    values (
      btrim(p_name), p_level, btrim(p_location), v_days, p_start_time, p_end_time,
      p_start_date, p_end_date, nullif(btrim(p_notes), '')
    )
    returning id into v_id;
  else
    update public.tajweed_courses set
      name = btrim(p_name),
      level = p_level,
      location = btrim(p_location),
      days = v_days,
      start_time = p_start_time,
      end_time = p_end_time,
      start_date = p_start_date,
      end_date = p_end_date,
      notes = nullif(btrim(p_notes), '')
    where id = p_id
    returning id into v_id;
    if v_id is null then
      raise exception 'course_not_found' using errcode = 'P0002';
    end if;
  end if;

  delete from public.tajweed_course_teachers
  where course_id = v_id and teacher_id <> all (coalesce(p_teacher_ids, '{}'));

  insert into public.tajweed_course_teachers (course_id, teacher_id)
  select v_id, t from unnest(coalesce(p_teacher_ids, '{}')) as t
  on conflict do nothing;

  return v_id;
end;
$$;

-- Adds and removes enrolled students. Direct removals close any pending
-- removal request for the same student.
create or replace function public.set_tajweed_enrollments(
  p_course_id uuid,
  p_add uuid[] default '{}',
  p_remove uuid[] default '{}'
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not exists (select 1 from public.tajweed_courses where id = p_course_id) then
    raise exception 'course_not_found' using errcode = 'P0002';
  end if;

  delete from public.tajweed_course_requests
  where course_id = p_course_id
    and kind = 'remove_student'
    and status = 'pending'
    and student_id = any (coalesce(p_remove, '{}'));

  delete from public.tajweed_enrollments
  where course_id = p_course_id and student_id = any (coalesce(p_remove, '{}'));

  insert into public.tajweed_enrollments (course_id, student_id)
  select p_course_id, s from unnest(coalesce(p_add, '{}')) as s
  on conflict do nothing;
end;
$$;

-- Saves one session's attendance: p_entries = [{"student_id": uuid, "status": "present"|"absent"|"excused"}].
-- The date must be a course day within the course dates and not in the future
-- (center time). RLS limits teachers to their own courses.
create or replace function public.record_tajweed_attendance(
  p_course_id uuid,
  p_session_date date,
  p_entries jsonb
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_course public.tajweed_courses;
  v_count integer;
begin
  if not (private.is_admin() or p_course_id in (select private.teacher_tajweed_course_ids())) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_course from public.tajweed_courses where id = p_course_id;
  if not found then
    raise exception 'course_not_found' using errcode = 'P0002';
  end if;
  if p_session_date < v_course.start_date or p_session_date > v_course.end_date then
    raise exception 'date_out_of_range' using errcode = '22023';
  end if;
  if not (extract(dow from p_session_date)::smallint = any (v_course.days)) then
    raise exception 'not_a_session_day' using errcode = '22023';
  end if;
  if p_session_date > (now() at time zone 'Asia/Hebron')::date then
    raise exception 'future_date' using errcode = '22023';
  end if;
  if jsonb_typeof(p_entries) <> 'array' then
    raise exception 'invalid_entries' using errcode = '22023';
  end if;

  insert into public.tajweed_attendance (course_id, student_id, session_date, status, recorded_by)
  select p_course_id, (e ->> 'student_id')::uuid, p_session_date, (e ->> 'status')::public.attendance_status,
    (select auth.uid())
  from jsonb_array_elements(p_entries) as e
  on conflict (course_id, student_id, session_date) do update
    set status = excluded.status, recorded_by = excluded.recorded_by, recorded_at = now();

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Applies a pending teacher request and returns the course id.
create or replace function public.approve_tajweed_request(p_request_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_request public.tajweed_course_requests;
  p jsonb;
  v_course_id uuid;
begin
  if not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_request from public.tajweed_course_requests where id = p_request_id for update;
  if not found then
    raise exception 'request_not_found' using errcode = 'P0002';
  end if;
  if v_request.status <> 'pending' then
    raise exception 'request_not_pending' using errcode = 'P0001';
  end if;

  p := v_request.payload;

  if v_request.kind = 'update_course' then
    update public.tajweed_courses c set
      location = case when p ? 'location' then btrim(p ->> 'location') else c.location end,
      days = case
        when p ? 'days' then
          array(select distinct d::smallint from jsonb_array_elements_text(p -> 'days') as d order by 1)
        else c.days
      end,
      start_time = case when p ? 'start_time' then (p ->> 'start_time')::time else c.start_time end,
      end_time = case when p ? 'end_time' then (p ->> 'end_time')::time else c.end_time end,
      start_date = case when p ? 'start_date' then (p ->> 'start_date')::date else c.start_date end,
      end_date = case when p ? 'end_date' then (p ->> 'end_date')::date else c.end_date end,
      notes = case when p ? 'notes' then nullif(btrim(p ->> 'notes'), '') else c.notes end
    where c.id = v_request.course_id
    returning c.id into v_course_id;

    if v_course_id is null then
      raise exception 'course_not_found' using errcode = 'P0002';
    end if;
  else
    -- Already removed by the admin meanwhile: approving is a no-op.
    delete from public.tajweed_enrollments
    where course_id = v_request.course_id and student_id = v_request.student_id;
    v_course_id := v_request.course_id;
  end if;

  update public.tajweed_course_requests
  set status = 'approved', reviewed_by = (select auth.uid()), reviewed_at = now()
  where id = p_request_id;

  return v_course_id;
end;
$$;

-- Students of a course with their attendance totals. security definer so a
-- course teacher sees students from other halaqat, limited to these columns;
-- a supervisor only gets students of their stages.
create or replace function public.tajweed_course_roster(p_course_id uuid)
returns table (
  student_id uuid,
  full_name text,
  national_id text,
  stage public.study_stage,
  halaqa_name text,
  guardian_name text,
  guardian_phone text,
  enrolled_at timestamptz,
  present integer,
  absent integer,
  excused integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    s.id,
    s.full_name,
    s.national_id,
    s.stage,
    h.name,
    s.guardian_name,
    s.guardian_phone,
    e.enrolled_at,
    (count(a.status) filter (where a.status = 'present'))::int,
    (count(a.status) filter (where a.status = 'absent'))::int,
    (count(a.status) filter (where a.status = 'excused'))::int
  from public.tajweed_enrollments e
  join public.students s on s.id = e.student_id
  left join public.halaqat h on h.id = s.halaqa_id
  left join public.tajweed_attendance a on a.course_id = e.course_id and a.student_id = e.student_id
  where e.course_id = p_course_id
    and (
      private.is_admin()
      or p_course_id in (select private.teacher_tajweed_course_ids())
      or s.stage = any (private.supervisor_stages())
    )
  group by s.id, h.name, e.enrolled_at
  order by s.full_name
$$;

-- The signed-in student's courses, teachers and own attendance totals.
create or replace function public.my_tajweed_courses()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'name', c.name,
        'level', c.level,
        'location', c.location,
        'days', c.days,
        'start_time', c.start_time,
        'end_time', c.end_time,
        'start_date', c.start_date,
        'end_date', c.end_date,
        'notes', c.notes,
        'teachers', coalesce(
          (
            select jsonb_agg(p.full_name order by p.full_name)
            from public.tajweed_course_teachers ct
            join public.profiles p on p.id = ct.teacher_id
            where ct.course_id = c.id
          ),
          '[]'::jsonb
        ),
        'present', (
          select count(*) from public.tajweed_attendance a
          where a.course_id = c.id and a.student_id = s.id and a.status = 'present'
        ),
        'absent', (
          select count(*) from public.tajweed_attendance a
          where a.course_id = c.id and a.student_id = s.id and a.status = 'absent'
        ),
        'excused', (
          select count(*) from public.tajweed_attendance a
          where a.course_id = c.id and a.student_id = s.id and a.status = 'excused'
        )
      )
      order by c.start_date desc
    ),
    '[]'::jsonb
  )
  from public.students s
  join public.tajweed_enrollments e on e.student_id = s.id
  join public.tajweed_courses c on c.id = e.course_id
  where s.profile_id = (select auth.uid())
$$;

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
    'tajweed_courses', (select count(*) from public.tajweed_courses),
    'pending_registrations', (select count(*) from public.registration_requests where status = 'pending'),
    'pending_edits',
      (select count(*) from public.student_edit_requests where status = 'pending')
      + (select count(*) from public.teacher_student_requests where status = 'pending')
      + (select count(*) from public.tajweed_course_requests where status = 'pending')
  );
end;
$$;

revoke execute on function
  public.save_tajweed_course(text, public.tajweed_level, text, smallint[], time, time, date, date, text, uuid[], uuid),
  public.set_tajweed_enrollments(uuid, uuid[], uuid[]),
  public.record_tajweed_attendance(uuid, date, jsonb),
  public.approve_tajweed_request(uuid),
  public.tajweed_course_roster(uuid),
  public.my_tajweed_courses()
from public, anon;
grant execute on function
  public.save_tajweed_course(text, public.tajweed_level, text, smallint[], time, time, date, date, text, uuid[], uuid),
  public.set_tajweed_enrollments(uuid, uuid[], uuid[]),
  public.record_tajweed_attendance(uuid, date, jsonb),
  public.approve_tajweed_request(uuid),
  public.tajweed_course_roster(uuid),
  public.my_tajweed_courses()
to authenticated;
