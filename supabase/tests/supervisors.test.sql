-- Supervisors: read-only access limited to their study stages. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;

select plan(11);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000020a', 'admin-sv@test.invalid'),
  ('00000000-0000-0000-0000-0000000002f1', 'supervisor-sv@test.invalid'),
  ('00000000-0000-0000-0000-0000000002b1', 'teacher-sv@test.invalid');
insert into public.profiles (id, role, national_id, full_name) values
  ('00000000-0000-0000-0000-00000000020a', 'admin', '100000200', 'مدير'),
  ('00000000-0000-0000-0000-0000000002f1', 'supervisor', '500000201', 'مشرف الإعدادي'),
  ('00000000-0000-0000-0000-0000000002b1', 'teacher', '200000201', 'محفظ');
insert into public.supervisors (id, stages) values ('00000000-0000-0000-0000-0000000002f1', '{preparatory}');
insert into public.teachers (id) values ('00000000-0000-0000-0000-0000000002b1');
insert into public.halaqat (id, name) values ('00000000-0000-0000-0000-0000000002d1', 'حلقة المشرفين');
insert into public.students (id, national_id, full_name, halaqa_id, stage) values
  ('00000000-0000-0000-0000-0000000002e1', '300000201', 'طالب إعدادي', '00000000-0000-0000-0000-0000000002d1',
   'preparatory'),
  ('00000000-0000-0000-0000-0000000002e2', '300000202', 'طالب ثانوي', '00000000-0000-0000-0000-0000000002d1',
   'secondary');
insert into public.tajweed_courses (id, name, location, days, start_time, end_time, start_date, end_date) values
  ('00000000-0000-0000-0000-0000000002c1', 'دورة المشرف', 'المسجد', '{6}', '16:00', '17:00', '2026-01-01', '2026-12-31'),
  ('00000000-0000-0000-0000-0000000002c2', 'دورة الثانوي', 'المسجد', '{6}', '16:00', '17:00', '2026-01-01', '2026-12-31');
insert into public.tajweed_enrollments (course_id, student_id) values
  ('00000000-0000-0000-0000-0000000002c1', '00000000-0000-0000-0000-0000000002e1'),
  ('00000000-0000-0000-0000-0000000002c1', '00000000-0000-0000-0000-0000000002e2'),
  ('00000000-0000-0000-0000-0000000002c2', '00000000-0000-0000-0000-0000000002e2');

create function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

select throws_ok(
  $$ insert into public.supervisors (id, stages) values ('00000000-0000-0000-0000-00000000020a', '{dropped_out}') $$,
  '23514', null, 'drop-outs are not a supervised stage'
);

select pg_temp.act_as('00000000-0000-0000-0000-0000000002f1');

select results_eq(
  $$ select full_name from public.students where id in
       ('00000000-0000-0000-0000-0000000002e1', '00000000-0000-0000-0000-0000000002e2') $$,
  $$ values ('طالب إعدادي'::text) $$,
  'supervisor reads only students of their stages'
);
select ok(
  (select count(*) from public.halaqat where id = '00000000-0000-0000-0000-0000000002d1') = 1,
  'supervisor reads halaqat'
);
select ok(
  (select count(*) from public.profiles where id = '00000000-0000-0000-0000-0000000002b1') = 1,
  'supervisor reads teacher names'
);
select results_eq(
  $$ select name from public.tajweed_courses where id in
       ('00000000-0000-0000-0000-0000000002c1', '00000000-0000-0000-0000-0000000002c2') $$,
  $$ values ('دورة المشرف'::text) $$,
  'supervisor sees only courses with students of their stages'
);
select is(
  (select count(*)::int from public.tajweed_course_roster('00000000-0000-0000-0000-0000000002c1')),
  1, 'supervisor roster is limited to their stages'
);
select is(
  (select student_count from public.tajweed_course_overview where id = '00000000-0000-0000-0000-0000000002c1'),
  1, 'course overview counts only their stages'
);

-- Writes are silently filtered (update/delete) or rejected (insert).
update public.students set full_name = 'تلاعب' where id = '00000000-0000-0000-0000-0000000002e1';
delete from public.tajweed_enrollments where course_id = '00000000-0000-0000-0000-0000000002c1';
select throws_ok(
  $$ insert into public.tajweed_enrollments (course_id, student_id)
     values ('00000000-0000-0000-0000-0000000002c2', '00000000-0000-0000-0000-0000000002e1') $$,
  '42501', null, 'supervisor cannot enroll'
);
select throws_ok(
  $$ select public.record_tajweed_attendance('00000000-0000-0000-0000-0000000002c1', '2026-01-03', '[]') $$,
  '42501', null, 'supervisor cannot take attendance'
);
reset role;

select is(
  (select full_name from public.students where id = '00000000-0000-0000-0000-0000000002e1'),
  'طالب إعدادي', 'supervisor update had no effect'
);
select is(
  (select count(*)::int from public.tajweed_enrollments where course_id = '00000000-0000-0000-0000-0000000002c1'),
  2, 'supervisor delete had no effect'
);

select * from finish();
rollback;
