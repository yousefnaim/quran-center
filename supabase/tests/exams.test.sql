-- Exams: constraints, the nomination flow and per-role visibility. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;

select plan(28);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000e0a', 'admin-ex@test.invalid'),
  ('00000000-0000-0000-0000-000000000eb1', 'teacher-ex1@test.invalid'),
  ('00000000-0000-0000-0000-000000000eb2', 'teacher-ex2@test.invalid'),
  ('00000000-0000-0000-0000-000000000ef1', 'supervisor-ex@test.invalid'),
  ('00000000-0000-0000-0000-000000000ec1', 'student-ex@test.invalid');
insert into public.profiles (id, role, national_id, full_name) values
  ('00000000-0000-0000-0000-000000000e0a', 'admin', '100000901', 'مدير الاختبارات'),
  ('00000000-0000-0000-0000-000000000eb1', 'teacher', '200000901', 'محفظ الاختبارات'),
  ('00000000-0000-0000-0000-000000000eb2', 'teacher', '200000902', 'محفظ آخر للاختبارات'),
  ('00000000-0000-0000-0000-000000000ef1', 'supervisor', '500000901', 'مشرف الابتدائي'),
  ('00000000-0000-0000-0000-000000000ec1', 'student', '300000901', 'طالب الاختبارات');
insert into public.teachers (id) values
  ('00000000-0000-0000-0000-000000000eb1'),
  ('00000000-0000-0000-0000-000000000eb2');
insert into public.supervisors (id, stages) values ('00000000-0000-0000-0000-000000000ef1', '{primary}');
insert into public.halaqat (id, name) values
  ('00000000-0000-0000-0000-000000000ed1', 'حلقة اختبارات 1'),
  ('00000000-0000-0000-0000-000000000ed2', 'حلقة اختبارات 2');
insert into public.halaqa_teachers (halaqa_id, teacher_id) values
  ('00000000-0000-0000-0000-000000000ed1', '00000000-0000-0000-0000-000000000eb1'),
  ('00000000-0000-0000-0000-000000000ed2', '00000000-0000-0000-0000-000000000eb2');
-- E1 (the student account, halaqa 1, primary), E2 (halaqa 1, secondary), E3 (halaqa 2, primary).
insert into public.students (id, national_id, full_name, halaqa_id, stage, profile_id) values
  ('00000000-0000-0000-0000-000000000ee1', '300000901', 'طالب الاختبارات', '00000000-0000-0000-0000-000000000ed1',
   'primary', '00000000-0000-0000-0000-000000000ec1'),
  ('00000000-0000-0000-0000-000000000ee2', '300000902', 'طالب ثانوي', '00000000-0000-0000-0000-000000000ed1',
   'secondary', null),
  ('00000000-0000-0000-0000-000000000ee3', '300000903', 'طالب الحلقة الثانية', '00000000-0000-0000-0000-000000000ed2',
   'primary', null);
insert into public.tajweed_courses (id, name, location, days, start_time, end_time, start_date, end_date) values
  ('00000000-0000-0000-0000-000000000e31', 'دورة اختبارات 1', 'المسجد', '{6}', '16:00', '17:00', '2026-01-01', '2026-12-31'),
  ('00000000-0000-0000-0000-000000000e32', 'دورة اختبارات 2', 'المسجد', '{6}', '16:00', '17:00', '2026-01-01', '2026-12-31');

create function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- Admin ------------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000e0a');

select lives_ok(
  $$ insert into public.exam_types (id, name, scope, pass_mark) values
       ('00000000-0000-0000-0000-000000000e11', 'اختبار مركزي تجريبي', 'juz', 60),
       ('00000000-0000-0000-0000-000000000e12', 'اختبار أحكام تجريبي', 'tajweed', 70),
       ('00000000-0000-0000-0000-000000000e13', 'اختبار عام تجريبي', 'general', 60) $$,
  'admin creates exam types'
);
select throws_ok(
  $$ insert into public.exam_types (name, scope) values ('  اختبار مركزي تجريبي ', 'general') $$,
  '23505', null, 'type names are unique ignoring surrounding spaces'
);
select lives_ok(
  $$ insert into public.student_exams (id, student_id, exam_type_id, juz_count, tajweed_course_id, subject) values
       ('00000000-0000-0000-0000-000000000e21', '00000000-0000-0000-0000-000000000ee1',
        '00000000-0000-0000-0000-000000000e11', 10, null, null),
       ('00000000-0000-0000-0000-000000000e22', '00000000-0000-0000-0000-000000000ee2',
        '00000000-0000-0000-0000-000000000e13', null, null, 'سورة البقرة'),
       ('00000000-0000-0000-0000-000000000e23', '00000000-0000-0000-0000-000000000ee3',
        '00000000-0000-0000-0000-000000000e11', 5, null, null),
       ('00000000-0000-0000-0000-000000000e24', '00000000-0000-0000-0000-000000000ee1',
        '00000000-0000-0000-0000-000000000e12', null, '00000000-0000-0000-0000-000000000e31', null) $$,
  'admin nominates students (default status candidate)'
);
select throws_ok(
  $$ insert into public.student_exams (student_id, exam_type_id, juz_count) values
       ('00000000-0000-0000-0000-000000000ee1', '00000000-0000-0000-0000-000000000e11', 10) $$,
  '23505', null, 'one open record per student, type and subject'
);
select throws_ok(
  $$ insert into public.student_exams (student_id, exam_type_id, subject) values
       ('00000000-0000-0000-0000-000000000ee1', '00000000-0000-0000-0000-000000000e11', 'نص') $$,
  '23514', null, 'the subject column must match the type scope'
);
select throws_ok(
  $$ insert into public.student_exams (student_id, exam_type_id, juz_count, subject) values
       ('00000000-0000-0000-0000-000000000ee1', '00000000-0000-0000-0000-000000000e11', 15, 'نص') $$,
  '23514', null, 'exactly one subject column is set'
);
select throws_ok(
  $$ update public.student_exams set status = 'passed', exam_date = '2026-10-01'
     where id = '00000000-0000-0000-0000-000000000e21' $$,
  '23514', null, 'a result needs a score'
);
select throws_ok(
  $$ update public.student_exams set status = 'passed', score = 92, exam_date = '2026-10-01'
     where id = '00000000-0000-0000-0000-000000000e21' $$,
  '23514', null, 'a pass needs a grade'
);
select throws_ok(
  $$ update public.student_exams set rejection_reason = 'سبب'
     where id = '00000000-0000-0000-0000-000000000e21' $$,
  '23514', null, 'only rejected records carry a rejection reason'
);
select lives_ok(
  $$ update public.student_exams set status = 'passed', score = 92, grade = 'excellent', exam_date = '2026-10-01'
     where id = '00000000-0000-0000-0000-000000000e21' $$,
  'admin records a pass'
);
select lives_ok(
  $$ insert into public.student_exams (id, student_id, exam_type_id, juz_count) values
       ('00000000-0000-0000-0000-000000000e25', '00000000-0000-0000-0000-000000000ee1',
        '00000000-0000-0000-0000-000000000e11', 10) $$,
  'a closed record does not block a new nomination'
);
select throws_ok(
  $$ update public.exam_types set scope = 'general' where id = '00000000-0000-0000-0000-000000000e11' $$,
  '23514', null, 'the scope of a type with records is locked'
);
update public.exam_types set is_active = false where id = '00000000-0000-0000-0000-000000000e13';
select throws_ok(
  $$ insert into public.student_exams (student_id, exam_type_id, subject) values
       ('00000000-0000-0000-0000-000000000ee3', '00000000-0000-0000-0000-000000000e13', 'سورة يس') $$,
  'P0001', 'exam_type_inactive', 'a disabled type takes no new nominations'
);
select throws_ok(
  $$ delete from public.tajweed_courses where id = '00000000-0000-0000-0000-000000000e31' $$,
  '23503', null, 'a tajweed course with exam records cannot be deleted'
);
reset role;

-- Teacher 1 (halaqa 1: E1, E2) -------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000eb1');

select lives_ok(
  $$ insert into public.student_exams (id, student_id, exam_type_id, juz_count, status) values
       ('00000000-0000-0000-0000-000000000e26', '00000000-0000-0000-0000-000000000ee2',
        '00000000-0000-0000-0000-000000000e11', 5, 'requested') $$,
  'teacher requests a nomination for their student'
);
select throws_ok(
  $$ insert into public.student_exams (student_id, exam_type_id, juz_count, status) values
       ('00000000-0000-0000-0000-000000000ee2', '00000000-0000-0000-0000-000000000e11', 20, 'candidate') $$,
  '42501', null, 'teacher cannot nominate directly'
);
select throws_ok(
  $$ insert into public.student_exams (student_id, exam_type_id, juz_count, status) values
       ('00000000-0000-0000-0000-000000000ee3', '00000000-0000-0000-0000-000000000e11', 20, 'requested') $$,
  '42501', null, 'teacher cannot request for a student outside their halaqat'
);
update public.student_exams set status = 'candidate' where id = '00000000-0000-0000-0000-000000000e26';
select is(
  (select status::text from public.student_exams where id = '00000000-0000-0000-0000-000000000e26'),
  'requested',
  'teacher cannot update records'
);
select results_eq(
  $$ select id from public.student_exams where id::text like '00000000-0000-0000-0000-000000000e2%' order by id $$,
  $$ values ('00000000-0000-0000-0000-000000000e21'::uuid), ('00000000-0000-0000-0000-000000000e22'::uuid),
            ('00000000-0000-0000-0000-000000000e24'::uuid), ('00000000-0000-0000-0000-000000000e25'::uuid),
            ('00000000-0000-0000-0000-000000000e26'::uuid) $$,
  'teacher sees the records of their halaqat only'
);
delete from public.student_exams where id = '00000000-0000-0000-0000-000000000e25';
select is(
  (select count(*)::int from public.student_exams where id = '00000000-0000-0000-0000-000000000e25'),
  1,
  'teacher cannot delete a nomination or a result'
);
delete from public.student_exams where id = '00000000-0000-0000-0000-000000000e26';
select is(
  (select count(*)::int from public.student_exams where id = '00000000-0000-0000-0000-000000000e26'),
  0,
  'teacher cancels their own pending request'
);
select lives_ok(
  $$ insert into public.student_exams (id, student_id, exam_type_id, juz_count, status) values
       ('00000000-0000-0000-0000-000000000e27', '00000000-0000-0000-0000-000000000ee1',
        '00000000-0000-0000-0000-000000000e11', 20, 'requested'),
       ('00000000-0000-0000-0000-000000000e28', '00000000-0000-0000-0000-000000000ee1',
        '00000000-0000-0000-0000-000000000e11', 25, 'requested') $$,
  'teacher sends two more requests'
);
reset role;

-- Admin reviews ----------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000e0a');
select lives_ok(
  $$ update public.student_exams
     set status = 'rejected', rejection_reason = 'لم يكتمل الحفظ', reviewed_by = auth.uid(), reviewed_at = now()
     where id = '00000000-0000-0000-0000-000000000e28' $$,
  'admin rejects a request with a reason'
);
reset role;

-- Supervisor (primary: E1, E3) -------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000ef1');
select results_eq(
  $$ select id from public.student_exams where id::text like '00000000-0000-0000-0000-000000000e2%' order by id $$,
  $$ values ('00000000-0000-0000-0000-000000000e21'::uuid), ('00000000-0000-0000-0000-000000000e23'::uuid),
            ('00000000-0000-0000-0000-000000000e24'::uuid), ('00000000-0000-0000-0000-000000000e25'::uuid),
            ('00000000-0000-0000-0000-000000000e27'::uuid), ('00000000-0000-0000-0000-000000000e28'::uuid) $$,
  'supervisor sees the records of their stages only'
);
reset role;

-- Student (E1) -----------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000ec1');
select results_eq(
  $$ select id from public.student_exams order by id $$,
  $$ values ('00000000-0000-0000-0000-000000000e21'::uuid), ('00000000-0000-0000-0000-000000000e24'::uuid),
            ('00000000-0000-0000-0000-000000000e25'::uuid) $$,
  'student sees own nominations and results, not requests or rejections'
);
select throws_ok(
  $$ insert into public.student_exams (student_id, exam_type_id, juz_count) values
       ('00000000-0000-0000-0000-000000000ee1', '00000000-0000-0000-0000-000000000e11', 30) $$,
  '42501', null, 'student cannot write records'
);
select results_eq(
  $$ select name from public.exam_tajweed_courses() where name like 'دورة اختبارات%' $$,
  $$ values ('دورة اختبارات 1'::text) $$,
  'student gets only the courses of their own exams'
);
reset role;

-- Teacher course names ---------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000eb1');
select is(
  (select count(*)::int from public.exam_tajweed_courses() where name like 'دورة اختبارات%'),
  2,
  'staff get every course name for nominations'
);
reset role;

select * from finish();
rollback;
