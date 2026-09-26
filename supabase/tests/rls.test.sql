-- Row Level Security tests for every role. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;

select plan(21);

-- -----------------------------------------------------------------------------
-- Fixtures (inserted as the owner, bypassing RLS)
-- -----------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.invalid'),
  ('00000000-0000-0000-0000-0000000000b1', 'teacher1@test.invalid'),
  ('00000000-0000-0000-0000-0000000000b2', 'teacher2@test.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'student1@test.invalid');

insert into public.profiles (id, role, national_id, full_name) values
  ('00000000-0000-0000-0000-00000000000a', 'admin', '100000000', 'المدير'),
  ('00000000-0000-0000-0000-0000000000b1', 'teacher', '200000001', 'محفظ أول'),
  ('00000000-0000-0000-0000-0000000000b2', 'teacher', '200000002', 'محفظ ثان'),
  ('00000000-0000-0000-0000-0000000000c1', 'student', '300000001', 'طالب أول');

insert into public.teachers (id) values
  ('00000000-0000-0000-0000-0000000000b1'),
  ('00000000-0000-0000-0000-0000000000b2');

insert into public.halaqat (id, name) values
  ('00000000-0000-0000-0000-0000000000d1', 'حلقة أولى'),
  ('00000000-0000-0000-0000-0000000000d2', 'حلقة ثانية');

insert into public.halaqa_teachers (halaqa_id, teacher_id) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000b1'),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000b2');

insert into public.students (id, national_id, full_name, halaqa_id, profile_id) values
  ('00000000-0000-0000-0000-0000000000e1', '300000001', 'طالب أول', '00000000-0000-0000-0000-0000000000d1',
   '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000e2', '300000002', 'طالب ثان', '00000000-0000-0000-0000-0000000000d2', null);

insert into public.registration_requests
  (national_id, full_name, stage, guardian_name, guardian_national_id, guardian_relation, guardian_phone)
values ('300000009', 'متقدم جديد', 'primary', 'ولي أمر المتقدم', '900000009', 'والده', '0599000009');

create function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- -----------------------------------------------------------------------------
-- Anonymous
-- -----------------------------------------------------------------------------
set local role anon;
select throws_ok('select * from public.students', '42501', null, 'anon cannot read students');
reset role;

-- -----------------------------------------------------------------------------
-- Teacher 1 (assigned to halaqa d1 only)
-- -----------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b1');

select is((select count(*)::int from public.students), 1, 'teacher sees only students of own halaqat');
select is((select count(*)::int from public.halaqat), 1, 'teacher sees only assigned halaqat');
select results_eq(
  $$ with u as (update public.students set full_name = 'x' where id = '00000000-0000-0000-0000-0000000000e2' returning 1)
     select count(*)::int from u $$,
  $$ values (0) $$,
  'teacher cannot update students of other halaqat'
);
select throws_ok(
  $$ insert into public.students (national_id, full_name, halaqa_id)
     values ('300000003', 'دخيل', '00000000-0000-0000-0000-0000000000d2') $$,
  '42501', null, 'teacher cannot add students to other halaqat'
);
select throws_ok(
  $$ insert into public.students (national_id, full_name, halaqa_id)
     values ('300000004', 'طالب جديد', '00000000-0000-0000-0000-0000000000d1') $$,
  '42501', null, 'teacher cannot add students directly (needs an approved request)'
);
select lives_ok(
  $$ update public.students set memorized_juz = 5, last_recitation_juz = 26, last_achievement = 'الملك'
     where id = '00000000-0000-0000-0000-0000000000e1' $$,
  'teacher updates memorization progress directly'
);
select throws_ok(
  $$ update public.students set full_name = 'اسم معدل' where id = '00000000-0000-0000-0000-0000000000e1' $$,
  '42501', 'requires_approval', 'teacher cannot change student details directly'
);
select throws_ok(
  $$ update public.students set national_id = '399999999' where id = '00000000-0000-0000-0000-0000000000e1' $$,
  '42501', 'national_id_locked', 'teacher cannot change a national ID'
);
select results_eq(
  $$ with d as (delete from public.students where id = '00000000-0000-0000-0000-0000000000e1' returning 1)
     select count(*)::int from d $$,
  $$ values (0) $$,
  'teacher cannot delete students'
);
select throws_ok(
  $$ insert into public.halaqat (name) values ('حلقة غير مصرح بها') $$,
  '42501', null, 'teacher cannot create halaqat'
);
select is((select count(*)::int from public.registration_requests), 0, 'teacher cannot see registration requests');
select throws_ok('select public.admin_dashboard_stats()', '42501', null, 'teacher cannot read admin stats');
reset role;

-- -----------------------------------------------------------------------------
-- Student 1
-- -----------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1');

select is((select count(*)::int from public.students), 1, 'student sees only own record');
select is((select count(*)::int from public.halaqat), 1, 'student sees only own halaqa');
select results_eq(
  $$ with u as (update public.students set memorized_juz = 30 where id = '00000000-0000-0000-0000-0000000000e1' returning 1)
     select count(*)::int from u $$,
  $$ values (0) $$,
  'student cannot edit own record'
);
reset role;

-- -----------------------------------------------------------------------------
-- Admin
-- -----------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');

-- Scoped to the fixtures so the test holds on a database with real data.
select is(
  (select count(*)::int from public.students where national_id like '30000000_'),
  2,
  'admin sees every student'
);
select is(
  (select (public.admin_dashboard_stats() ->> 'pending_registrations')::int),
  (select count(*)::int from public.registration_requests where status = 'pending'),
  'admin dashboard counts pending registrations'
);
select lives_ok(
  $$ select public.approve_registration(
       (select id from public.registration_requests where national_id = '300000009'),
       '00000000-0000-0000-0000-0000000000d1') $$,
  'admin approves a registration (security invoker, admin RLS)'
);
select is(
  (select halaqa_id from public.students where national_id = '300000009'),
  '00000000-0000-0000-0000-0000000000d1'::uuid,
  'approved applicant becomes a student in the chosen halaqa'
);
select results_eq(
  $$ select stage::text, guardian_name, guardian_national_id, guardian_relation, guardian_phone
     from public.students where national_id = '300000009' $$,
  $$ values ('primary'::text, 'ولي أمر المتقدم'::text, '900000009'::text, 'والده'::text, '0599000009'::text) $$,
  'approval copies stage and guardian details to the student'
);
reset role;

select * from finish();
rollback;
