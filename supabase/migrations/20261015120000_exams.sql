-- =============================================================================
-- Exams (الاختبارات)
--
-- * The admin defines free exam types. A type's scope decides what each record
--   covers: a number of juz, one tajweed course, or a free-text subject.
-- * One record per student and exam: candidate → passed / failed, with a score
--   out of 100 and a grade. A teacher nominates their own students as
--   `requested` records that the admin approves (→ candidate) or rejects.
-- =============================================================================

create type public.exam_scope as enum ('juz', 'tajweed', 'general');
create type public.exam_status as enum ('requested', 'candidate', 'passed', 'failed', 'rejected');
create type public.exam_grade as enum ('excellent', 'very_good', 'good', 'acceptable');

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------

create table public.exam_types (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  scope public.exam_scope not null,
  pass_mark smallint not null default 60 check (pass_mark between 0 and 100),
  description text check (description is null or char_length(description) <= 300),
  -- Disabled types keep their history but take no new nominations.
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index exam_types_name_unique on public.exam_types (lower(btrim(name)));

create trigger exam_types_touch before update on public.exam_types
  for each row execute function private.touch_updated_at();

create table public.student_exams (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  exam_type_id uuid not null references public.exam_types (id) on delete restrict,
  -- What is examined: exactly one of these, matching the type's scope.
  juz_count smallint check (juz_count between 1 and 30),
  tajweed_course_id uuid references public.tajweed_courses (id) on delete restrict,
  subject text check (subject is null or char_length(btrim(subject)) between 2 and 120),
  status public.exam_status not null default 'candidate',
  score numeric(5, 2) check (score between 0 and 100),
  grade public.exam_grade,
  -- Expected date for a candidate, actual date for a result.
  exam_date date,
  notes text check (notes is null or char_length(notes) <= 300),
  requested_by uuid references public.profiles (id) on delete set null default auth.uid(),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text check (rejection_reason is null or char_length(rejection_reason) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(juz_count, tajweed_course_id, subject) = 1),
  check ((status in ('passed', 'failed')) = (score is not null)),
  check (status not in ('passed', 'failed') or exam_date is not null),
  check ((status = 'passed') = (grade is not null)),
  check (status = 'rejected' or rejection_reason is null)
);

-- One open (requested or candidate) record per student, type and subject.
create unique index student_exams_one_open on public.student_exams (
  student_id,
  exam_type_id,
  coalesce(juz_count, 0),
  coalesce(tajweed_course_id, '00000000-0000-0000-0000-000000000000'::uuid),
  lower(btrim(coalesce(subject, '')))
) where status in ('requested', 'candidate');

create index student_exams_student_idx on public.student_exams (student_id);
create index student_exams_type_idx on public.student_exams (exam_type_id);
create index student_exams_status_idx on public.student_exams (status, created_at);
create index student_exams_course_idx on public.student_exams (tajweed_course_id);
create index student_exams_requested_by_idx on public.student_exams (requested_by);
create index student_exams_reviewed_by_idx on public.student_exams (reviewed_by);

create trigger student_exams_touch before update on public.student_exams
  for each row execute function private.touch_updated_at();

-- -----------------------------------------------------------------------------
-- Triggers
-- -----------------------------------------------------------------------------

-- The subject column must match the type's scope; disabled types take no new rows.
create or replace function private.validate_student_exam()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_scope public.exam_scope;
  v_active boolean;
begin
  select scope, is_active into v_scope, v_active from public.exam_types where id = new.exam_type_id;
  if v_scope is null then
    raise exception 'exam_type_not_found' using errcode = '23503';
  end if;
  if tg_op = 'INSERT' and not v_active then
    raise exception 'exam_type_inactive' using errcode = 'P0001';
  end if;
  if (v_scope = 'juz' and new.juz_count is null)
     or (v_scope = 'tajweed' and new.tajweed_course_id is null)
     or (v_scope = 'general' and new.subject is null) then
    raise exception 'exam_subject_mismatch' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger student_exams_validate before insert or update on public.student_exams
  for each row execute function private.validate_student_exam();

-- A type's scope cannot change once records depend on it.
create or replace function private.guard_exam_type_scope()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.scope <> old.scope and exists (select 1 from public.student_exams where exam_type_id = old.id) then
    raise exception 'exam_type_scope_locked' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger exam_types_guard_scope before update of scope on public.exam_types
  for each row execute function private.guard_exam_type_scope();

-- -----------------------------------------------------------------------------
-- Helper functions
-- -----------------------------------------------------------------------------

create or replace function private.teacher_student_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.id from public.students s where s.halaqa_id in (select private.teacher_halaqa_ids())
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

alter table public.exam_types enable row level security;
alter table public.student_exams enable row level security;

revoke all on public.exam_types, public.student_exams from anon;
grant select, insert, update, delete on public.exam_types, public.student_exams to authenticated, service_role;

-- exam_types: names are not sensitive; every signed-in user needs them.
create policy "exam_types: signed-in read"
  on public.exam_types for select to authenticated
  using (true);
create policy "exam_types: admin insert"
  on public.exam_types for insert to authenticated
  with check ((select private.is_admin()));
create policy "exam_types: admin update"
  on public.exam_types for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy "exam_types: admin delete"
  on public.exam_types for delete to authenticated
  using ((select private.is_admin()));

-- student_exams
create policy "student_exams: admin all"
  on public.student_exams for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy "student_exams: halaqa teachers, stage supervisors and the student read"
  on public.student_exams for select to authenticated
  using (
    student_id in (select private.teacher_student_ids())
    or student_id in (select private.supervisor_student_ids())
    or (student_id = (select private.own_student_id()) and status in ('candidate', 'passed', 'failed'))
  );
create policy "student_exams: teacher requests for own students"
  on public.student_exams for insert to authenticated
  with check (
    (select private.current_app_role()) = 'teacher'
    and status = 'requested'
    and requested_by = (select auth.uid())
    and reviewed_by is null
    and reviewed_at is null
    and student_id in (select private.teacher_student_ids())
  );
create policy "student_exams: teacher cancels own pending request"
  on public.student_exams for delete to authenticated
  using (
    (select private.current_app_role()) = 'teacher'
    and status = 'requested'
    and requested_by = (select auth.uid())
  );

-- -----------------------------------------------------------------------------
-- RPC
-- -----------------------------------------------------------------------------

-- Tajweed course names for exam subjects. The course table's own policy only
-- shows a teacher their courses and a student none, so this returns id and name
-- only: every course to staff, and to a student the courses of their own exams.
create or replace function public.exam_tajweed_courses()
returns table (id uuid, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.name
  from public.tajweed_courses c
  where private.current_app_role() in ('admin', 'teacher', 'supervisor')
     or c.id in (
       select e.tajweed_course_id
       from public.student_exams e
       where e.student_id = private.own_student_id()
         and e.status in ('candidate', 'passed', 'failed')
     )
  order by c.name
$$;

revoke execute on function public.exam_tajweed_courses() from public, anon;
grant execute on function public.exam_tajweed_courses() to authenticated;
