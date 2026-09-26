-- WhatsApp group invite link per halaqa, shown to its students and teachers.

alter table public.halaqat
  add column whatsapp_url text
    check (whatsapp_url is null or whatsapp_url ~ '^https://chat\.whatsapp\.com/[A-Za-z0-9]{10,40}$');

-- Expose the link on the overview (new columns must be appended to a view).
create or replace view public.halaqa_overview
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
  ) as teachers,
  h.whatsapp_url
from public.halaqat h;

-- save_halaqa gains the link. NULL keeps the current link (so older clients
-- never wipe it); an empty string clears it.
drop function public.save_halaqa(text, text, uuid[], uuid);

create function public.save_halaqa(
  p_name text,
  p_notes text,
  p_teacher_ids uuid[],
  p_id uuid default null,
  p_whatsapp_url text default null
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
    insert into public.halaqat (name, notes, whatsapp_url)
    values (btrim(p_name), nullif(btrim(p_notes), ''), nullif(btrim(p_whatsapp_url), ''))
    returning id into v_id;
  else
    update public.halaqat
    set
      name = btrim(p_name),
      notes = nullif(btrim(p_notes), ''),
      whatsapp_url = case when p_whatsapp_url is null then whatsapp_url else nullif(btrim(p_whatsapp_url), '') end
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

revoke execute on function public.save_halaqa(text, text, uuid[], uuid, text) from public, anon;
grant execute on function public.save_halaqa(text, text, uuid[], uuid, text) to authenticated;
