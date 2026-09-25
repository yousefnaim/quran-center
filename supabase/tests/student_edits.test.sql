-- Student self-service edit requests. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;

select plan(10);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.invalid'),
  ('00000000-0000-0000-0000-0000000000b1', 'teacher1@test.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'student1@test.invalid'),
  ('00000000-0000-0000-0000-0000000000c2', 'student2@test.invalid');

insert into public.profiles (id, role, national_id, full_name) values
  ('00000000-0000-0000-0000-00000000000a', 'admin', '100000000', 'المدير'),
  ('00000000-0000-0000-0000-0000000000b1', 'teacher', '200000001', 'محفظ'),
  ('00000000-0000-0000-0000-0000000000c1', 'student', '300000001', 'طالب أول'),
  ('00000000-0000-0000-0000-0000000000c2', 'student', '300000002', 'طالب ثان');
insert into public.teachers (id) values ('00000000-0000-0000-0000-0000000000b1');
insert into public.halaqat (id, name) values ('00000000-0000-0000-0000-0000000000d1', 'حلقة اختبار التعديلات');
insert into public.halaqa_teachers (halaqa_id, teacher_id)
  values ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000b1');
insert into public.students (id, national_id, full_name, halaqa_id, profile_id, memorized_juz) values
  ('00000000-0000-0000-0000-0000000000e1', '300000001', 'طالب أول', '00000000-0000-0000-0000-0000000000d1',
   '00000000-0000-0000-0000-0000000000c1', 3),
  ('00000000-0000-0000-0000-0000000000e2', '300000002', 'طالب ثان', '00000000-0000-0000-0000-0000000000d1',
   '00000000-0000-0000-0000-0000000000c2', 1);

create function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

-- Student 1 ---------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1');

select lives_ok(
  $$ insert into public.student_edit_requests (student_id, changes)
     values ('00000000-0000-0000-0000-0000000000e1', '{"full_name": "طالب أول معدل", "stage": "secondary"}') $$,
  'student can request an edit of own data'
);
select throws_ok(
  $$ insert into public.student_edit_requests (student_id, changes)
     values ('00000000-0000-0000-0000-0000000000e2', '{"full_name": "تلاعب"}') $$,
  '42501', null, 'student cannot request edits for another student'
);
select throws_ok(
  $$ update public.student_edit_requests set changes = '{"memorized_juz": 30}'
     where student_id = '00000000-0000-0000-0000-0000000000e1' $$,
  '23514', null, 'protected fields (memorization) cannot be requested'
);
select throws_ok(
  $$ update public.student_edit_requests set status = 'approved'
     where student_id = '00000000-0000-0000-0000-0000000000e1' $$,
  '42501', null, 'student cannot approve own request'
);
select throws_ok(
  'select public.approve_student_edit((select id from public.student_edit_requests limit 1))',
  '42501', null, 'student cannot call the approval RPC'
);
select is((select count(*)::int from public.student_edit_requests), 1, 'student sees only own requests');
reset role;

-- Teacher ---------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b1');
select is((select count(*)::int from public.student_edit_requests), 0, 'teachers do not see edit requests');
reset role;

-- Admin -----------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$ select public.approve_student_edit(
       (select id from public.student_edit_requests where student_id = '00000000-0000-0000-0000-0000000000e1')) $$,
  'admin approves the request'
);
select results_eq(
  $$ select full_name, stage::text, memorized_juz::numeric from public.students
     where id = '00000000-0000-0000-0000-0000000000e1' $$,
  $$ values ('طالب أول معدل'::text, 'secondary'::text, 3::numeric) $$,
  'approved changes are applied and untouched fields keep their values'
);
select is(
  (select status::text from public.student_edit_requests where student_id = '00000000-0000-0000-0000-0000000000e1'),
  'approved',
  'request is closed as approved'
);
reset role;

select * from finish();
rollback;
