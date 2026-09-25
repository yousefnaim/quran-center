-- =============================================================================
-- Quran center — core schema
-- Roles: admin (center manager), teacher (محفظ), student (طالب)
-- Every auth user has exactly one row in public.profiles holding its role.
-- =============================================================================

create schema if not exists private;

create type public.app_role as enum ('admin', 'teacher', 'student');
create type public.sponsorship_status as enum ('none', 'candidate', 'sponsored');
create type public.registration_status as enum ('pending', 'approved', 'rejected');

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null,
  national_id text not null check (national_id ~ '^[0-9]{9}$'),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (role, national_id)
);

create table public.teachers (
  id uuid primary key references public.profiles (id) on delete cascade,
  phone text check (phone is null or phone ~ '^\+?[0-9]{7,15}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.halaqat (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  notes text check (notes is null or char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index halaqat_name_unique on public.halaqat (lower(btrim(name)));

-- A halaqa can have several teachers and a teacher can run several halaqat.
create table public.halaqa_teachers (
  halaqa_id uuid not null references public.halaqat (id) on delete cascade,
  teacher_id uuid not null references public.teachers (id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (halaqa_id, teacher_id)
);

create index halaqa_teachers_teacher_idx on public.halaqa_teachers (teacher_id);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  national_id text not null unique check (national_id ~ '^[0-9]{9}$'),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  birth_date date check (birth_date is null or birth_date > date '1920-01-01'),
  guardian_phone text check (guardian_phone is null or guardian_phone ~ '^\+?[0-9]{7,15}$'),
  sponsorship public.sponsorship_status not null default 'none',
  memorized_juz numeric(3, 1) not null default 0 check (memorized_juz between 0 and 30),
  halaqa_id uuid references public.halaqat (id) on delete restrict,
  -- Linked lazily on the student's first login.
  profile_id uuid unique references public.profiles (id) on delete set null,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index students_halaqa_idx on public.students (halaqa_id);
create index students_full_name_idx on public.students (full_name);
create index students_created_by_idx on public.students (created_by);

-- Self-registrations from unknown national IDs, reviewed by the admin.
create table public.registration_requests (
  id uuid primary key default gen_random_uuid(),
  national_id text not null check (national_id ~ '^[0-9]{9}$'),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  birth_date date check (birth_date is null or birth_date > date '1920-01-01'),
  guardian_phone text check (guardian_phone is null or guardian_phone ~ '^\+?[0-9]{7,15}$'),
  status public.registration_status not null default 'pending',
  rejection_reason text check (rejection_reason is null or char_length(rejection_reason) <= 300),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index registration_requests_one_pending
  on public.registration_requests (national_id)
  where status = 'pending';
create index registration_requests_reviewed_by_idx on public.registration_requests (reviewed_by);
create index registration_requests_national_id_idx
  on public.registration_requests (national_id, created_at desc);

-- -----------------------------------------------------------------------------
-- Helper functions (private schema = not exposed through the Data API)
-- -----------------------------------------------------------------------------

create or replace function private.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid())
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_app_role() = 'admin', false)
$$;

create or replace function private.teacher_halaqa_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select halaqa_id from public.halaqa_teachers where teacher_id = (select auth.uid())
$$;

create or replace function private.student_halaqa_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select halaqa_id from public.students where profile_id = (select auth.uid())
$$;

-- Functions are executable by PUBLIC by default; only signed-in users (for RLS
-- policies) and the service role (for triggers during trusted writes) need these.
revoke execute on all functions in schema private from public, anon;
grant usage on schema private to authenticated, service_role;
grant execute on all functions in schema private to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Triggers
-- -----------------------------------------------------------------------------

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();
create trigger halaqat_touch before update on public.halaqat
  for each row execute function private.touch_updated_at();
create trigger students_touch before update on public.students
  for each row execute function private.touch_updated_at();

-- Teachers may add/edit students, but identity & ownership columns are
-- reserved for the admin (or trusted server code using the service role).
create or replace function private.guard_student_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or private.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.profile_id := null;
    new.created_by := (select auth.uid());
    return new;
  end if;

  if new.national_id is distinct from old.national_id then
    raise exception 'national_id_locked' using errcode = '42501';
  end if;
  new.profile_id := old.profile_id;
  new.created_by := old.created_by;
  return new;
end;
$$;

create trigger students_guard before insert or update on public.students
  for each row execute function private.guard_student_columns();

-- Keep the student's login profile name in sync with the roster.
create or replace function private.sync_student_profile_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.profile_id is not null and new.full_name is distinct from old.full_name then
    update public.profiles set full_name = new.full_name where id = new.profile_id;
  end if;
  return new;
end;
$$;

create trigger students_sync_profile after update of full_name on public.students
  for each row execute function private.sync_student_profile_name();

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.teachers enable row level security;
alter table public.halaqat enable row level security;
alter table public.halaqa_teachers enable row level security;
alter table public.students enable row level security;
alter table public.registration_requests enable row level security;

-- Explicit Data API grants: new Supabase projects no longer expose public
-- tables automatically. RLS decides which rows each signed-in user reaches;
-- anon gets nothing (unauthenticated flows run on the server with the service role).
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;

-- profiles
create policy "profiles: read own, admin all, teachers see teachers"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or (select private.is_admin())
    or (role = 'teacher' and (select private.current_app_role()) = 'teacher')
  );
create policy "profiles: admin update"
  on public.profiles for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- teachers
create policy "teachers: admin and teachers read"
  on public.teachers for select to authenticated
  using ((select private.is_admin()) or (select private.current_app_role()) = 'teacher');
create policy "teachers: admin write"
  on public.teachers for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- halaqat
create policy "halaqat: admin, assigned teachers, own student read"
  on public.halaqat for select to authenticated
  using (
    (select private.is_admin())
    or id in (select private.teacher_halaqa_ids())
    or id = (select private.student_halaqa_id())
  );
create policy "halaqat: admin insert"
  on public.halaqat for insert to authenticated
  with check ((select private.is_admin()));
create policy "halaqat: admin update"
  on public.halaqat for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy "halaqat: admin delete"
  on public.halaqat for delete to authenticated
  using ((select private.is_admin()));

-- halaqa_teachers
create policy "halaqa_teachers: admin and assigned teachers read"
  on public.halaqa_teachers for select to authenticated
  using ((select private.is_admin()) or halaqa_id in (select private.teacher_halaqa_ids()));
create policy "halaqa_teachers: admin insert"
  on public.halaqa_teachers for insert to authenticated
  with check ((select private.is_admin()));
create policy "halaqa_teachers: admin delete"
  on public.halaqa_teachers for delete to authenticated
  using ((select private.is_admin()));

-- students
create policy "students: admin, halaqa teachers, self read"
  on public.students for select to authenticated
  using (
    (select private.is_admin())
    or halaqa_id in (select private.teacher_halaqa_ids())
    or profile_id = (select auth.uid())
  );
create policy "students: admin or halaqa teacher insert"
  on public.students for insert to authenticated
  with check (
    (select private.is_admin())
    or halaqa_id in (select private.teacher_halaqa_ids())
  );
create policy "students: admin or halaqa teacher update"
  on public.students for update to authenticated
  using (
    (select private.is_admin())
    or halaqa_id in (select private.teacher_halaqa_ids())
  )
  with check (
    (select private.is_admin())
    or halaqa_id in (select private.teacher_halaqa_ids())
  );
create policy "students: admin delete"
  on public.students for delete to authenticated
  using ((select private.is_admin()));

-- registration_requests (created by the server with the service role)
create policy "registration_requests: admin read"
  on public.registration_requests for select to authenticated
  using ((select private.is_admin()));
create policy "registration_requests: admin update"
  on public.registration_requests for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- -----------------------------------------------------------------------------
-- Read models
-- -----------------------------------------------------------------------------

create view public.halaqa_overview
with (security_invoker = true) as
select
  h.id,
  h.name,
  h.notes,
  h.created_at,
  (select count(*) from public.students s where s.halaqa_id = h.id)::int as student_count,
  coalesce(
    (
      select jsonb_agg(jsonb_build_object('id', p.id, 'full_name', p.full_name) order by p.full_name)
      from public.halaqa_teachers ht
      join public.profiles p on p.id = ht.teacher_id
      where ht.halaqa_id = h.id
    ),
    '[]'::jsonb
  ) as teachers
from public.halaqat h;

create view public.teacher_overview
with (security_invoker = true) as
select
  t.id,
  p.national_id,
  p.full_name,
  t.phone,
  t.is_active,
  t.created_at,
  coalesce(
    (
      select jsonb_agg(jsonb_build_object('id', h.id, 'name', h.name) order by h.name)
      from public.halaqa_teachers ht
      join public.halaqat h on h.id = ht.halaqa_id
      where ht.teacher_id = t.id
    ),
    '[]'::jsonb
  ) as halaqat,
  (
    select count(*)
    from public.students s
    where s.halaqa_id in (select ht.halaqa_id from public.halaqa_teachers ht where ht.teacher_id = t.id)
  )::int as student_count
from public.teachers t
join public.profiles p on p.id = t.id;

revoke all on public.halaqa_overview, public.teacher_overview from anon;
grant select on public.halaqa_overview, public.teacher_overview to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- RPCs
-- -----------------------------------------------------------------------------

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
    'pending_registrations', (select count(*) from public.registration_requests where status = 'pending')
  );
end;
$$;

-- Atomically turns a pending registration into a student.
-- security invoker: the admin RLS policies on students/registration_requests authorize it.
create or replace function public.approve_registration(p_request_id uuid, p_halaqa_id uuid default null)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_request public.registration_requests;
  v_student_id uuid;
begin
  if not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_request
  from public.registration_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'request_not_found' using errcode = 'P0002';
  end if;
  if v_request.status <> 'pending' then
    raise exception 'request_not_pending' using errcode = 'P0001';
  end if;

  insert into public.students (national_id, full_name, birth_date, guardian_phone, halaqa_id, created_by)
  values (
    v_request.national_id,
    v_request.full_name,
    v_request.birth_date,
    v_request.guardian_phone,
    p_halaqa_id,
    (select auth.uid())
  )
  returning id into v_student_id;

  update public.registration_requests
  set status = 'approved', reviewed_by = (select auth.uid()), reviewed_at = now()
  where id = p_request_id;

  return v_student_id;
end;
$$;

revoke execute on function public.admin_dashboard_stats() from public, anon;
revoke execute on function public.approve_registration(uuid, uuid) from public, anon;
grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.approve_registration(uuid, uuid) to authenticated;

-- Creates or updates a halaqa and replaces its teacher assignments in one transaction.
-- security invoker: the admin-only RLS policies do the authorization.
create or replace function public.save_halaqa(
  p_name text,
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
begin
  if not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_id is null then
    insert into public.halaqat (name, notes) values (btrim(p_name), nullif(btrim(p_notes), ''))
    returning id into v_id;
  else
    update public.halaqat set name = btrim(p_name), notes = nullif(btrim(p_notes), '')
    where id = p_id
    returning id into v_id;
    if v_id is null then
      raise exception 'halaqa_not_found' using errcode = 'P0002';
    end if;
  end if;

  delete from public.halaqa_teachers
  where halaqa_id = v_id and teacher_id <> all (coalesce(p_teacher_ids, '{}'));

  insert into public.halaqa_teachers (halaqa_id, teacher_id)
  select v_id, t from unnest(coalesce(p_teacher_ids, '{}')) as t
  on conflict do nothing;

  return v_id;
end;
$$;

-- Replaces the set of halaqat a teacher is assigned to.
create or replace function public.set_teacher_halaqat(p_teacher_id uuid, p_halaqa_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  delete from public.halaqa_teachers
  where teacher_id = p_teacher_id and halaqa_id <> all (coalesce(p_halaqa_ids, '{}'));

  insert into public.halaqa_teachers (halaqa_id, teacher_id)
  select h, p_teacher_id from unnest(coalesce(p_halaqa_ids, '{}')) as h
  on conflict do nothing;
end;
$$;

revoke execute on function public.save_halaqa(text, text, uuid[], uuid) from public, anon;
revoke execute on function public.set_teacher_halaqat(uuid, uuid[]) from public, anon;
grant execute on function public.save_halaqa(text, text, uuid[], uuid) to authenticated;
grant execute on function public.set_teacher_halaqat(uuid, uuid[]) to authenticated;
