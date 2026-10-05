-- Personal read-only projection: never expose a colleague's entry, roster or audit.
-- Definer is intentional: students cannot read sheets and teachers cannot read staff
-- rosters. Identity comes exclusively from auth.uid(), without caller-supplied IDs.
create function private.my_center_attendance()
returns table (sheet_id uuid, attendance_date date, status public.center_attendance_status, scope_name text, activity text)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_role public.app_role := private.current_app_role();
  v_participant uuid;
  v_kind text;
begin
  if v_user is null then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_role = 'student' then
    select s.id into v_participant from public.students s where s.profile_id = v_user;
    v_kind := 'students';
  elsif v_role = 'teacher' and private.attendance_teacher_active() then
    v_participant := v_user;
    v_kind := 'staff';
  else
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select s.id, s.attendance_date, e.status, s.scope_name, s.activity
    from public.attendance_entries e
    join public.attendance_sheets s on s.id = e.sheet_id
    where e.participant_key = v_participant and e.participant_role = v_role::text
      and s.kind = v_kind and s.completed and e.status is not null
    order by s.attendance_date desc, s.id;
end;
$$;
revoke all on function private.my_center_attendance() from public, anon;
grant execute on function private.my_center_attendance() to authenticated;

create function public.my_center_attendance()
returns table (sheet_id uuid, attendance_date date, status public.center_attendance_status, scope_name text, activity text)
language sql stable security invoker set search_path = '' as $$
  select * from private.my_center_attendance();
$$;
revoke all on function public.my_center_attendance() from public, anon;
grant execute on function public.my_center_attendance() to authenticated;
