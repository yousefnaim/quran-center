-- Self-registration collects the same student + guardian details the roster holds,
-- and approval copies them onto the new student row.

alter table public.registration_requests
  add column stage public.study_stage,
  add column guardian_name text
    check (guardian_name is null or char_length(btrim(guardian_name)) between 2 and 120),
  add column guardian_national_id text
    check (guardian_national_id is null or guardian_national_id ~ '^[0-9]{9}$'),
  add column guardian_relation text
    check (guardian_relation is null or char_length(btrim(guardian_relation)) between 2 and 30);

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

  insert into public.students (
    national_id, full_name, birth_date, stage,
    guardian_name, guardian_national_id, guardian_relation, guardian_phone,
    halaqa_id, created_by
  )
  values (
    v_request.national_id,
    v_request.full_name,
    v_request.birth_date,
    v_request.stage,
    v_request.guardian_name,
    v_request.guardian_national_id,
    v_request.guardian_relation,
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
