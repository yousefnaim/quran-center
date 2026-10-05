begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-000000009101','personal-student@test.invalid'),
 ('00000000-0000-0000-0000-000000009102','personal-teacher@test.invalid'),
 ('00000000-0000-0000-0000-000000009103','personal-other-teacher@test.invalid'),
 ('00000000-0000-0000-0000-000000009104','personal-supervisor@test.invalid');
insert into public.profiles(id,role,national_id,full_name) values
 ('00000000-0000-0000-0000-000000009101','student','300009101','طالب سجل الحضور'),
 ('00000000-0000-0000-0000-000000009102','teacher','200009102','محفظ سجل الحضور'),
 ('00000000-0000-0000-0000-000000009103','teacher','200009103','محفظ آخر'),
 ('00000000-0000-0000-0000-000000009104','supervisor','500009104','مشرف آخر');
insert into public.teachers(id) values ('00000000-0000-0000-0000-000000009102'),('00000000-0000-0000-0000-000000009103');
insert into public.halaqat(id,name) values ('00000000-0000-0000-0000-000000009201','حلقة السجل'),('00000000-0000-0000-0000-000000009202','حلقة جديدة');
insert into public.students(id,national_id,full_name,halaqa_id,profile_id) values
 ('00000000-0000-0000-0000-000000009301','300009101','طالب سجل الحضور','00000000-0000-0000-0000-000000009201','00000000-0000-0000-0000-000000009101'),
 ('00000000-0000-0000-0000-000000009302','300009302','طالب آخر','00000000-0000-0000-0000-000000009201',null);
insert into public.attendance_sheets(id,kind,halaqa_id,scope_key,scope_name,attendance_date,activity,completed,updated_by_name)
select ('00000000-0000-0000-0000-00000000940' || n)::uuid,'students','00000000-0000-0000-0000-000000009201','00000000-0000-0000-0000-000000009201','حلقة السجل',date '2000-01-01'+n,'تسميع',n < 5,'الإدارة' from generate_series(1,5) n;
insert into public.attendance_entries(sheet_id,participant_key,full_name,national_id,participant_role,status)
select ('00000000-0000-0000-0000-00000000940' || n)::uuid,'00000000-0000-0000-0000-000000009301','طالب سجل الحضور','300009101','student',
 (array['present','absent','late','excused','absent'])[n]::public.center_attendance_status from generate_series(1,5) n;
insert into public.attendance_entries(sheet_id,participant_key,full_name,national_id,participant_role,status) values
 ('00000000-0000-0000-0000-000000009401','00000000-0000-0000-0000-000000009302','طالب آخر','300009302','student','absent');
insert into public.attendance_sheets(id,kind,scope_key,scope_name,attendance_date,completed,updated_by_name) values
 ('00000000-0000-0000-0000-000000009411','staff','00000000-0000-0000-0000-000000000000','المحفّظون والمشرفون','2000-01-02',true,'الإدارة'),
 ('00000000-0000-0000-0000-000000009412','staff','00000000-0000-0000-0000-000000000000','المحفّظون والمشرفون','2000-01-03',false,'الإدارة');
insert into public.attendance_entries(sheet_id,participant_key,full_name,national_id,participant_role,status) values
 ('00000000-0000-0000-0000-000000009411','00000000-0000-0000-0000-000000009102','محفظ سجل الحضور','200009102','teacher','late'),
 ('00000000-0000-0000-0000-000000009411','00000000-0000-0000-0000-000000009103','محفظ آخر','200009103','teacher','absent'),
 ('00000000-0000-0000-0000-000000009412','00000000-0000-0000-0000-000000009102','محفظ سجل الحضور','200009102','teacher','present');
create function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
 perform set_config('request.jwt.claims',json_build_object('sub',p_user,'role','authenticated')::text,true);
 perform set_config('role','authenticated',true);
end;
$$;
select pg_temp.act_as('00000000-0000-0000-0000-000000009101');
select is((select count(*)::int from public.my_center_attendance()),4,'student sees only own completed history, never draft or peer');
select results_eq($$select status::text from public.my_center_attendance()$$,$$values ('excused'),('late'),('absent'),('present')$$,'all four statuses are shown latest first');
select is((select count(*)::int from public.attendance_entries where participant_key='00000000-0000-0000-0000-000000009301'),0,'personal projection does not open underlying rosters');
select is((select count(*)::int from public.attendance_changes),0,'student cannot read audit');
reset role;
select set_config('request.jwt.claims','{}',true);
update public.students set halaqa_id='00000000-0000-0000-0000-000000009202' where id='00000000-0000-0000-0000-000000009301';
select pg_temp.act_as('00000000-0000-0000-0000-000000009101');
select is((select count(*)::int from public.my_center_attendance() where scope_name='حلقة السجل'),4,'personal history survives moving to a new halaqa');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-000000009102');
select is((select count(*)::int from public.my_center_attendance()),1,'teacher sees own completed staff entry only');
select is((select status::text from public.my_center_attendance()),'late','teacher gets actual staff attendance, not students or colleague');
select is((select count(*)::int from public.attendance_sheets where kind='staff'),0,'teacher still cannot read staff sheets');
select throws_ok($$update public.attendance_entries set status='present' where participant_key='00000000-0000-0000-0000-000000009102'$$,'42501',null,'personal history grants no editing');
reset role;
update public.teachers set is_active=false where id='00000000-0000-0000-0000-000000009102';
select pg_temp.act_as('00000000-0000-0000-0000-000000009102');
select throws_ok($$select * from public.my_center_attendance()$$,'42501','forbidden','inactive teacher cannot invoke personal history');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-000000009104');
select throws_ok($$select * from public.my_center_attendance()$$,'42501','forbidden','supervisor has no new access');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-000000009199');
select throws_ok($$select * from public.my_center_attendance()$$,'42501','forbidden','missing profile denied');
reset role;
set local role anon;
select throws_ok($$select * from public.my_center_attendance()$$,'42501',null,'anonymous caller denied');
reset role;
select * from finish();
rollback;
