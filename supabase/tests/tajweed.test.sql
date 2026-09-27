-- Tajweed courses: teacher scope, attendance rules and the approval flow. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;

select plan(24);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000010a', 'admin-tj@test.invalid'),
  ('00000000-0000-0000-0000-0000000001b1', 'teacher-tj1@test.invalid'),
  ('00000000-0000-0000-0000-0000000001b2', 'teacher-tj2@test.invalid'),
  ('00000000-0000-0000-0000-0000000001c1', 'student-tj1@test.invalid');
insert into public.profiles (id, role, national_id, full_name) values
  ('00000000-0000-0000-0000-00000000010a', 'admin', '100000100', 'مدير الدورات'),
  ('00000000-0000-0000-0000-0000000001b1', 'teacher', '200000101', 'محفظ الدورة'),
  ('00000000-0000-0000-0000-0000000001b2', 'teacher', '200000102', 'محفظ آخر'),
  ('00000000-0000-0000-0000-0000000001c1', 'student', '300000101', 'طالب الدورة');
insert into public.teachers (id) values
  ('00000000-0000-0000-0000-0000000001b1'),
  ('00000000-0000-0000-0000-0000000001b2');
insert into public.halaqat (id, name) values
  ('00000000-0000-0000-0000-0000000001d1', 'حلقة اختبار الدورات');
-- The students are NOT in teacher 1's halaqa: course access must not depend on it.
insert into public.students (id, national_id, full_name, halaqa_id, stage, profile_id) values
  ('00000000-0000-0000-0000-0000000001e1', '300000101', 'طالب الدورة', '00000000-0000-0000-0000-0000000001d1',
   'primary', '00000000-0000-0000-0000-0000000001c1'),
  ('00000000-0000-0000-0000-0000000001e2', '300000102', 'طالب ثان', '00000000-0000-0000-0000-0000000001d1',
   'secondary', null),
  ('00000000-0000-0000-0000-0000000001e3', '300000103', 'طالب خارج الدورة', null, 'primary', null);

create function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- The last Sunday on or before today in center time (always a valid, non-future session day).
create function pg_temp.last_sunday() returns date language sql as $$
  select (now() at time zone 'Asia/Hebron')::date
    - extract(dow from (now() at time zone 'Asia/Hebron')::date)::int
$$;

-- Admin -----------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000010a');

select lives_ok(
  format(
    $$ select public.save_tajweed_course('دورة اختبار الأحكام', 'beginner', 'المسجد', '{0,2}', '16:30', '17:30',
         %L, %L, null, '{00000000-0000-0000-0000-0000000001b1}') $$,
    pg_temp.last_sunday() - 14, pg_temp.last_sunday() + 60
  ),
  'admin creates a course with a teacher'
);
select lives_ok(
  $$ select public.set_tajweed_enrollments(
       (select id from public.tajweed_courses where name = 'دورة اختبار الأحكام'),
       '{00000000-0000-0000-0000-0000000001e1,00000000-0000-0000-0000-0000000001e2}') $$,
  'admin enrolls two students'
);
select throws_ok(
  $$ select public.save_tajweed_course('دورة معكوسة', 'beginner', 'المسجد', '{0}', '17:30', '16:30',
       '2026-01-01', '2026-02-01', null, '{}') $$,
  '23514', null, 'end time must follow start time'
);
select throws_ok(
  $$ select public.save_tajweed_course('دورة أيام خاطئة', 'beginner', 'المسجد', '{7}', '16:30', '17:30',
       '2026-01-01', '2026-02-01', null, '{}') $$,
  '23514', null, 'weekdays are 0–6'
);
reset role;

-- Teacher 1 (assigned) --------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-0000000001b1');

select is((select count(*)::int from public.tajweed_courses), 1, 'assigned teacher sees the course');
select is(
  (select count(*)::int from public.tajweed_course_roster((select id from public.tajweed_courses))),
  2, 'assigned teacher sees the roster, whatever the students'' halaqa'
);
select is((select count(*)::int from public.students), 0, 'course teachers get no direct access to students');
select throws_ok(
  $$ insert into public.tajweed_enrollments (course_id, student_id)
     values ((select id from public.tajweed_courses), '00000000-0000-0000-0000-0000000001e3') $$,
  '42501', null, 'teacher cannot enroll students'
);
select throws_ok(
  $$ select public.set_tajweed_enrollments((select id from public.tajweed_courses), '{}',
       '{00000000-0000-0000-0000-0000000001e1}') $$,
  '42501', null, 'teacher cannot remove students directly'
);
select is(
  public.record_tajweed_attendance(
    (select id from public.tajweed_courses), pg_temp.last_sunday(),
    '[{"student_id": "00000000-0000-0000-0000-0000000001e1", "status": "present"},
      {"student_id": "00000000-0000-0000-0000-0000000001e2", "status": "absent"}]'
  ),
  2, 'teacher records attendance for a session day'
);
select is(
  public.record_tajweed_attendance(
    (select id from public.tajweed_courses), pg_temp.last_sunday(),
    '[{"student_id": "00000000-0000-0000-0000-0000000001e2", "status": "excused"}]'
  ),
  1, 'recording again updates the mark'
);
select throws_ok(
  format(
    $$ select public.record_tajweed_attendance((select id from public.tajweed_courses), %L,
         '[{"student_id": "00000000-0000-0000-0000-0000000001e1", "status": "present"}]') $$,
    pg_temp.last_sunday() + 1
  ),
  '22023', null, 'Monday is not a session day'
);
select throws_ok(
  format(
    $$ select public.record_tajweed_attendance((select id from public.tajweed_courses), %L,
         '[{"student_id": "00000000-0000-0000-0000-0000000001e1", "status": "present"}]') $$,
    pg_temp.last_sunday() + 7
  ),
  '22023', null, 'future sessions cannot be recorded'
);
select throws_ok(
  format(
    $$ select public.record_tajweed_attendance((select id from public.tajweed_courses), %L,
         '[{"student_id": "00000000-0000-0000-0000-0000000001e3", "status": "present"}]') $$,
    pg_temp.last_sunday()
  ),
  '23503', null, 'attendance only for enrolled students'
);
select lives_ok(
  $$ insert into public.tajweed_course_requests (kind, course_id, payload, reason)
     values ('update_course', (select id from public.tajweed_courses), '{"location": "قاعة المركز", "days": [1, 3]}',
             'تغيير القاعة') $$,
  'teacher requests a course change'
);
select lives_ok(
  $$ insert into public.tajweed_course_requests (kind, course_id, student_id)
     values ('remove_student', (select id from public.tajweed_courses), '00000000-0000-0000-0000-0000000001e2') $$,
  'teacher requests removing an enrolled student'
);
select throws_ok(
  $$ insert into public.tajweed_course_requests (kind, course_id, student_id)
     values ('remove_student', (select id from public.tajweed_courses), '00000000-0000-0000-0000-0000000001e3') $$,
  '42501', null, 'cannot request removing a student who is not enrolled'
);
select throws_ok(
  $$ select public.approve_tajweed_request((select id from public.tajweed_course_requests limit 1)) $$,
  '42501', null, 'teacher cannot approve'
);
reset role;

-- Teacher 2 (not assigned) ----------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-0000000001b2');
select is((select count(*)::int from public.tajweed_courses), 0, 'other teachers do not see the course');
select is(
  (select count(*)::int from public.tajweed_course_roster(
    (select id from public.tajweed_courses where name = 'دورة اختبار الأحكام'))),
  0, 'other teachers get an empty roster'
);
reset role;

-- Admin approves --------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000010a');
select lives_ok(
  $$ select public.approve_tajweed_request(id) from public.tajweed_course_requests where status = 'pending' $$,
  'admin approves both requests'
);
select results_eq(
  $$ select location, days from public.tajweed_courses where name = 'دورة اختبار الأحكام' $$,
  $$ values ('قاعة المركز'::text, '{1,3}'::smallint[]) $$,
  'approved course change is applied'
);
select is(
  (select count(*)::int from public.tajweed_enrollments e join public.tajweed_courses c on c.id = e.course_id
   where c.name = 'دورة اختبار الأحكام'),
  1, 'approved removal drops the student (and their attendance)'
);
reset role;

-- Student ---------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-0000000001c1');
select is(
  (select jsonb_array_length(public.my_tajweed_courses())), 1, 'student sees their own course'
);
reset role;

select * from finish();
rollback;
