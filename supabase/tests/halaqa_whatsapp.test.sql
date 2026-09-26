-- Halaqa WhatsApp group links. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;

select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'student1@test.invalid');
insert into public.profiles (id, role, national_id, full_name) values
  ('00000000-0000-0000-0000-00000000000a', 'admin', '100000000', 'المدير'),
  ('00000000-0000-0000-0000-0000000000c1', 'student', '300000001', 'طالب');

create function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- Admin -----------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');

select lives_ok(
  $$ select public.save_halaqa('حلقة رابط الاختبار', '', '{}', null, 'https://chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv') $$,
  'admin creates a halaqa with a WhatsApp link'
);
select lives_ok(
  $$ select public.save_halaqa('حلقة رابط الاختبار', 'ملاحظة', '{}',
       (select id from public.halaqat where name = 'حلقة رابط الاختبار')) $$,
  'saving without a link argument (older clients)'
);
select is(
  (select whatsapp_url from public.halaqa_overview where name = 'حلقة رابط الاختبار'),
  'https://chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv',
  'a missing link argument keeps the stored link'
);
select throws_ok(
  $$ update public.halaqat set whatsapp_url = 'https://evil.example.com/join'
     where name = 'حلقة رابط الاختبار' $$,
  '23514', null, 'only chat.whatsapp.com invite links are accepted'
);
reset role;

insert into public.students (national_id, full_name, halaqa_id, profile_id)
select '300000001', 'طالب', id, '00000000-0000-0000-0000-0000000000c1'
from public.halaqat where name = 'حلقة رابط الاختبار';

-- Student -----------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1');
select is(
  (select whatsapp_url from public.halaqat),
  'https://chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv',
  'a student sees the link of their own halaqa'
);
reset role;

-- Clearing ----------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
-- Separate statements: a query only sees rows as they were when it started.
select public.save_halaqa('حلقة رابط الاختبار', '', '{}',
  (select id from public.halaqat where name = 'حلقة رابط الاختبار'), '');
select is(
  (select whatsapp_url from public.halaqat where name = 'حلقة رابط الاختبار'),
  null,
  'an empty link clears it'
);
reset role;

select * from finish();
rollback;
