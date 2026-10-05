-- Attendance is separate from tajweed; snapshots survive account/roster changes.
create type public.center_attendance_status as enum ('present', 'absent', 'late', 'excused');

create table public.attendance_sheets (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('students', 'staff')),
  halaqa_id uuid references public.halaqat(id) on delete set null,
  scope_key uuid not null,
  scope_name text not null,
  attendance_date date not null,
  activity text not null default '' check (char_length(activity) <= 500),
  completed boolean not null default false,
  revision integer not null default 1 check (revision > 0),
  updated_by uuid references public.profiles(id) on delete set null,
  updated_by_name text not null,
  updated_at timestamptz not null default now(),
  unique (kind, scope_key, attendance_date),
  check (not completed or kind = 'staff' or char_length(btrim(activity)) > 0)
);
create index attendance_sheets_date_idx on public.attendance_sheets(attendance_date);
create index attendance_sheets_halaqa_idx on public.attendance_sheets(halaqa_id);
create index attendance_sheets_updated_by_idx on public.attendance_sheets(updated_by);

create table public.attendance_entries (
  sheet_id uuid not null references public.attendance_sheets(id) on delete cascade,
  participant_key uuid not null,
  full_name text not null,
  national_id text not null,
  participant_role text not null check (participant_role in ('student','teacher','supervisor')),
  status public.center_attendance_status,
  primary key (sheet_id, participant_key)
);
create index attendance_entries_participant_idx on public.attendance_entries(participant_key);

create table public.attendance_changes (
  id uuid primary key default gen_random_uuid(),
  sheet_id uuid not null references public.attendance_sheets(id) on delete cascade,
  revision integer not null,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  changed_at timestamptz not null default now(),
  before_value jsonb,
  after_value jsonb not null,
  unique(sheet_id, revision)
);
create index attendance_changes_actor_idx on public.attendance_changes(actor_id);

alter table public.attendance_sheets enable row level security;
alter table public.attendance_entries enable row level security;
alter table public.attendance_changes enable row level security;
revoke all on public.attendance_sheets, public.attendance_entries, public.attendance_changes from anon, authenticated;
grant select on public.attendance_sheets, public.attendance_entries, public.attendance_changes to authenticated;
grant all on public.attendance_sheets, public.attendance_entries, public.attendance_changes to service_role;

create policy "attendance: admin or assigned active teacher reads" on public.attendance_sheets
for select to authenticated using (
  (select private.is_admin()) or (
    kind = 'students' and (select private.current_app_role()) = 'teacher'
    and halaqa_id in (select halaqa_id from public.halaqa_teachers where teacher_id = (select auth.uid()))
  )
);
create policy "attendance entries: visible sheet" on public.attendance_entries
for select to authenticated using (sheet_id in (select id from public.attendance_sheets));
create policy "attendance changes: visible sheet" on public.attendance_changes
for select to authenticated using (sheet_id in (select id from public.attendance_sheets));

-- Private definer is necessary for snapshot creation and append-only audit writes.
-- All mutation grants are withheld from clients. This function checks the caller,
-- scope and roster itself; its public wrapper is SECURITY INVOKER.
create function private.save_center_attendance(
  p_kind text, p_halaqa_id uuid, p_date date, p_activity text,
  p_completed boolean, p_revision integer, p_entries jsonb
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_role public.app_role;
  v_name text;
  v_scope uuid;
  v_scope_name text;
  v_sheet public.attendance_sheets;
  v_before jsonb;
  v_after jsonb;
  v_count integer;
begin
  if v_user is null then raise exception 'forbidden' using errcode = '42501'; end if;
  v_role := private.current_app_role();
  if p_kind is null or p_kind not in ('students','staff') or
     not coalesce(v_role = 'admin' or (v_role = 'teacher' and p_kind = 'students'), false) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_kind = 'students' then
    select name into v_scope_name from public.halaqat where id = p_halaqa_id;
    if not found then raise exception 'halaqa_not_found' using errcode = '22023'; end if;
    if v_role <> 'admin' and not exists (
      select 1 from public.halaqa_teachers where halaqa_id = p_halaqa_id and teacher_id = v_user
    ) then raise exception 'forbidden' using errcode = '42501'; end if;
    v_scope := p_halaqa_id;
  else
    if p_halaqa_id is not null then raise exception 'invalid_scope' using errcode = '22023'; end if;
    v_scope := '00000000-0000-0000-0000-000000000000';
    v_scope_name := 'المحفّظون والمشرفون';
  end if;
  if p_date is null or p_date > (now() at time zone 'Asia/Hebron')::date then
    raise exception 'invalid_date' using errcode = '22023';
  end if;
  if p_completed is null or p_revision is null or p_revision < 0 or p_activity is null or char_length(p_activity) > 500 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if p_entries is null or jsonb_typeof(p_entries) <> 'array' then
    raise exception 'invalid_entries' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(p_entries) e where
    jsonb_typeof(e) <> 'object' or not (e ? 'id') or not (e ? 'status') or
    jsonb_typeof(e->'id') <> 'string' or
    (e->'status' <> 'null'::jsonb and (jsonb_typeof(e->'status') <> 'string' or
      e->>'status' not in ('present','absent','late','excused')))
  ) then raise exception 'invalid_entries' using errcode = '22023'; end if;
  if (select count(*) from jsonb_array_elements(p_entries)) <>
     (select count(distinct (e->>'id')::uuid) from jsonb_array_elements(p_entries) e) then
    raise exception 'invalid_entries' using errcode = '22023';
  end if;

  -- Serializes even first saves, where a row does not yet exist.
  perform pg_advisory_xact_lock(hashtextextended(p_kind || v_scope::text || p_date::text, 0));
  select * into v_sheet from public.attendance_sheets
    where kind = p_kind and scope_key = v_scope and attendance_date = p_date for update;
  if found then
    if v_sheet.revision <> p_revision then raise exception 'revision_conflict' using errcode = '40001'; end if;
    select jsonb_build_object('activity',v_sheet.activity,'completed',v_sheet.completed,'entries',
      (select jsonb_agg(jsonb_build_object('id',participant_key,'status',status) order by participant_key)
       from public.attendance_entries where sheet_id = v_sheet.id)) into v_before;
  else
    if p_revision <> 0 then raise exception 'revision_conflict' using errcode = '40001'; end if;
    select full_name into v_name from public.profiles where id = v_user;
    insert into public.attendance_sheets(kind,halaqa_id,scope_key,scope_name,attendance_date,updated_by,updated_by_name)
    values(p_kind,p_halaqa_id,v_scope,v_scope_name,p_date,v_user,v_name) returning * into v_sheet;
    if p_kind = 'students' then
      insert into public.attendance_entries(sheet_id,participant_key,full_name,national_id,participant_role)
      select v_sheet.id,id,full_name,national_id,'student' from public.students where halaqa_id = p_halaqa_id;
    else
      insert into public.attendance_entries(sheet_id,participant_key,full_name,national_id,participant_role)
      select v_sheet.id,p.id,p.full_name,p.national_id,p.role::text from public.profiles p
      where (p.role = 'teacher' and exists(select 1 from public.teachers t where t.id = p.id and t.is_active))
         or (p.role = 'supervisor' and exists(select 1 from public.supervisors s where s.id = p.id and s.is_active));
    end if;
  end if;
  select count(*) into v_count from public.attendance_entries where sheet_id = v_sheet.id;
  if v_count = 0 then raise exception 'empty_roster' using errcode = '22023'; end if;
  if v_count <> jsonb_array_length(p_entries) or exists (
    select 1 from jsonb_array_elements(p_entries) e where not exists (
      select 1 from public.attendance_entries a where a.sheet_id = v_sheet.id and a.participant_key = (e->>'id')::uuid
    )
  ) then raise exception 'roster_changed' using errcode = '22023'; end if;
  if v_sheet.completed and not p_completed then raise exception 'already_completed' using errcode = '22023'; end if;
  if p_completed and ((p_kind = 'students' and char_length(btrim(p_activity)) = 0) or
     exists(select 1 from jsonb_array_elements(p_entries) e where e->'status' = 'null'::jsonb)) then
    raise exception 'incomplete_sheet' using errcode = '22023';
  end if;
  update public.attendance_entries a set status = (e->>'status')::public.center_attendance_status
  from jsonb_array_elements(p_entries) e where a.sheet_id = v_sheet.id and a.participant_key = (e->>'id')::uuid;
  select full_name into v_name from public.profiles where id = v_user;
  update public.attendance_sheets set activity = btrim(p_activity), completed = p_completed,
    revision = p_revision + 1, updated_by = v_user, updated_by_name = v_name, updated_at = now()
    where id = v_sheet.id;
  select jsonb_build_object('activity',btrim(p_activity),'completed',p_completed,'entries',
    (select jsonb_agg(jsonb_build_object('id',participant_key,'status',status) order by participant_key)
     from public.attendance_entries where sheet_id = v_sheet.id)) into v_after;
  insert into public.attendance_changes(sheet_id,revision,actor_id,actor_name,before_value,after_value)
  values(v_sheet.id,p_revision + 1,v_user,v_name,v_before,v_after);
  return v_sheet.id;
end;
$$;
revoke all on function private.save_center_attendance(text,uuid,date,text,boolean,integer,jsonb) from public, anon;
grant execute on function private.save_center_attendance(text,uuid,date,text,boolean,integer,jsonb) to authenticated;

create function public.save_center_attendance(
  p_kind text, p_halaqa_id uuid, p_date date, p_activity text,
  p_completed boolean, p_revision integer, p_entries jsonb
) returns uuid language sql security invoker set search_path = '' as $$
  select private.save_center_attendance(p_kind,p_halaqa_id,p_date,p_activity,p_completed,p_revision,p_entries)
$$;
revoke all on function public.save_center_attendance(text,uuid,date,text,boolean,integer,jsonb) from public, anon;
grant execute on function public.save_center_attendance(text,uuid,date,text,boolean,integer,jsonb) to authenticated;
