-- Teacher student requests (create / update) approved by the admin. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;

select plan(12);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.invalid'),
  ('00000000-0000-0000-0000-0000000000b1', 'teacher1@test.invalid'),
  ('00000000-0000-0000-0000-0000000000b2', 'teacher2@test.invalid');
insert into public.profiles (id, role, national_id, full_name) values
  ('00000000-0000-0000-0000-00000000000a', 'admin', '100000000', 'المدير'),
  ('00000000-0000-0000-0000-0000000000b1', 'teacher', '200000001', 'محفظ أول'),
  ('00000000-0000-0000-0000-0000000000b2', 'teacher', '200000002', 'محفظ ثان');
insert into public.teachers (id) values
  ('00000000-0000-0000-0000-0000000000b1'),
  ('00000000-0000-0000-0000-0000000000b2');
insert into public.halaqat (id, name) values
  ('00000000-0000-0000-0000-0000000000d1', 'حلقة طلبات أولى'),
  ('00000000-0000-0000-0000-0000000000d2', 'حلقة طلبات ثانية');
insert into public.halaqa_teachers (halaqa_id, teacher_id) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000b1'),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000b2');
insert into public.students (id, national_id, full_name, halaqa_id) values
  ('00000000-0000-0000-0000-0000000000e1', '300000001', 'طالب الحلقة الأولى', '00000000-0000-0000-0000-0000000000d1'),
  ('00000000-0000-0000-0000-0000000000e2', '300000002', 'طالب الحلقة الثانية', '00000000-0000-0000-0000-0000000000d2');

create function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- Teacher 1 -----------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b1');

select lives_ok(
  $$ insert into public.teacher_student_requests (kind, payload) values ('create',
       '{"national_id": "300000005", "full_name": "طالب جديد بطلب", "halaqa_id": "00000000-0000-0000-0000-0000000000d1",
         "stage": "primary", "guardian_phone": "0599000005"}') $$,
  'teacher requests a new student in their halaqa'
);
select throws_ok(
  $$ insert into public.teacher_student_requests (kind, payload) values ('create',
       '{"national_id": "300000006", "full_name": "دخيل", "halaqa_id": "00000000-0000-0000-0000-0000000000d2"}') $$,
  '42501', null, 'teacher cannot request a student in another halaqa'
);
select lives_ok(
  $$ insert into public.teacher_student_requests (kind, student_id, payload) values ('update',
       '00000000-0000-0000-0000-0000000000e1', '{"full_name": "طالب الحلقة الأولى معدل", "sponsorship": "sponsored"}') $$,
  'teacher requests a change to their own student'
);
select throws_ok(
  $$ insert into public.teacher_student_requests (kind, student_id, payload) values ('update',
       '00000000-0000-0000-0000-0000000000e2', '{"full_name": "تلاعب"}') $$,
  '42501', null, 'teacher cannot request changes to another halaqa''s student'
);
select throws_ok(
  $$ insert into public.teacher_student_requests (kind, student_id, payload) values ('update',
       '00000000-0000-0000-0000-0000000000e1', '{"profile_id": "x"}') $$,
  '23514', null, 'unknown columns cannot be requested'
);
select throws_ok(
  $$ update public.teacher_student_requests set status = 'approved' where kind = 'create' $$,
  '42501', null, 'teacher cannot approve their own request'
);
select throws_ok(
  $$ select public.approve_teacher_request((select id from public.teacher_student_requests where kind = 'create' and payload ->> 'national_id' = '300000005')) $$,
  '42501', null, 'teacher cannot call the approval RPC'
);
reset role;

-- Teacher 2 -----------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b2');
select is((select count(*)::int from public.teacher_student_requests), 0, 'teachers do not see each other''s requests');
reset role;

-- Admin ---------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$ select public.approve_teacher_request((select id from public.teacher_student_requests where kind = 'create' and payload ->> 'national_id' = '300000005')) $$,
  'admin approves the new student'
);
select results_eq(
  $$ select full_name, halaqa_id, stage::text, guardian_phone, created_by from public.students where national_id = '300000005' $$,
  $$ values ('طالب جديد بطلب'::text, '00000000-0000-0000-0000-0000000000d1'::uuid, 'primary'::text, '0599000005'::text,
             '00000000-0000-0000-0000-0000000000b1'::uuid) $$,
  'approved creation inserts the student, credited to the requesting teacher'
);
select lives_ok(
  $$ select public.approve_teacher_request((select id from public.teacher_student_requests where kind = 'update' and student_id = '00000000-0000-0000-0000-0000000000e1')) $$,
  'admin approves the change'
);
select results_eq(
  $$ select full_name, sponsorship::text from public.students where id = '00000000-0000-0000-0000-0000000000e1' $$,
  $$ values ('طالب الحلقة الأولى معدل'::text, 'sponsored'::text) $$,
  'approved change is applied'
);
reset role;

select * from finish();
rollback;
