begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-00000000800a','attendance-admin@test.invalid'),
 ('00000000-0000-0000-0000-0000000080b1','attendance-teacher1@test.invalid'),
 ('00000000-0000-0000-0000-0000000080b2','attendance-teacher2@test.invalid'),
 ('00000000-0000-0000-0000-0000000080f1','attendance-supervisor@test.invalid'),
 ('00000000-0000-0000-0000-0000000080c1','attendance-student@test.invalid');
insert into public.profiles(id,role,national_id,full_name) values
 ('00000000-0000-0000-0000-00000000800a','admin','100008000','مدير الحضور'),
 ('00000000-0000-0000-0000-0000000080b1','teacher','200008001','محفظ أول'),
 ('00000000-0000-0000-0000-0000000080b2','teacher','200008002','محفظ ثان'),
 ('00000000-0000-0000-0000-0000000080f1','supervisor','500008001','مشرف الحضور'),
 ('00000000-0000-0000-0000-0000000080c1','student','300008001','طالب الحضور');
insert into public.teachers(id) values ('00000000-0000-0000-0000-0000000080b1'),('00000000-0000-0000-0000-0000000080b2');
insert into public.supervisors(id,stages) values ('00000000-0000-0000-0000-0000000080f1','{primary}');
insert into public.halaqat(id,name) values ('00000000-0000-0000-0000-0000000080d1','حلقة اختبار الحضور'),('00000000-0000-0000-0000-0000000080d2','حلقة أخرى للحضور');
insert into public.halaqa_teachers(halaqa_id,teacher_id) values ('00000000-0000-0000-0000-0000000080d1','00000000-0000-0000-0000-0000000080b1');
insert into public.students(id,national_id,full_name,halaqa_id,profile_id) values
 ('00000000-0000-0000-0000-0000000080e1','300008001','طالب أول','00000000-0000-0000-0000-0000000080d1','00000000-0000-0000-0000-0000000080c1'),
 ('00000000-0000-0000-0000-0000000080e2','300008002','طالب ثان','00000000-0000-0000-0000-0000000080d2',null);

create function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
 perform set_config('request.jwt.claims',json_build_object('sub',p_user,'role','authenticated')::text,true);
 perform set_config('role','authenticated',true);
end;
$$;
create function pg_temp.save_student(p_revision integer,p_status text,p_completed boolean default false,p_activity text default '')
returns uuid language sql as $$
 select public.save_center_attendance('students','00000000-0000-0000-0000-0000000080d1','2000-01-01',p_activity,p_completed,p_revision,
 jsonb_build_array(jsonb_build_object('id','00000000-0000-0000-0000-0000000080e1','status',p_status)))
$$;

select pg_temp.act_as('00000000-0000-0000-0000-0000000080b1');
select lives_ok($$select pg_temp.save_student(0,null)$$,'assigned teacher saves unmarked draft');
select is((select count(*)::int from public.attendance_entries where sheet_id in(select id from public.attendance_sheets where halaqa_id='00000000-0000-0000-0000-0000000080d1') and status is null),1,'draft has no default present/absent');
select throws_ok($$select public.save_center_attendance('students','00000000-0000-0000-0000-0000000080d2','2000-01-01','',false,0,'[]')$$,'42501','forbidden','other halaqa forbidden');
select throws_ok($$select public.save_center_attendance('staff',null,'2000-01-01','',false,0,'[]')$$,'42501','forbidden','teacher cannot save staff');
select throws_ok($$update public.attendance_entries set status='present'$$,'42501',null,'direct writes denied even for own sheet');
select throws_ok($$select public.save_center_attendance('students','00000000-0000-0000-0000-0000000080d1','2000-01-01','',false,1,'[{"id":"00000000-0000-0000-0000-0000000080e1","status":"late"},{"id":"00000000-0000-0000-0000-0000000080e1","status":"late"}]')$$,'22023','invalid_entries','duplicate participants rejected');
select throws_ok($$select public.save_center_attendance('students','00000000-0000-0000-0000-0000000080d1','2000-01-01','',false,1,'[{"id":"00000000-0000-0000-0000-0000000080e2","status":"present"}]')$$,'22023','roster_changed','outsider rejected');
select throws_ok($$select pg_temp.save_student(1,null,true,'تسميع')$$,'22023','incomplete_sheet','all statuses required to complete');
select throws_ok($$select pg_temp.save_student(1,'present',true)$$,'22023','incomplete_sheet','activity required to complete');
select is((select revision from public.attendance_sheets where halaqa_id='00000000-0000-0000-0000-0000000080d1'),1,'failed saves are atomic');
select lives_ok($$select pg_temp.save_student(1,'late',true,'تسميع')$$,'teacher completes sheet with late status');
select throws_ok($$select pg_temp.save_student(1,'absent',true,'تسميع')$$,'40001','revision_conflict','stale version cannot overwrite');
select throws_ok($$select pg_temp.save_student(0,'absent',true,'تسميع')$$,'40001','revision_conflict','duplicate first save cannot overwrite existing sheet');
select throws_ok($$select pg_temp.save_student(2,'late',false,'تسميع')$$,'22023','already_completed','completed sheet cannot become draft');
select lives_ok($$select pg_temp.save_student(2,'excused',true,'مراجعة')$$,'teacher can correct completed attendance');
select is((select before_value->'entries'->0->>'status' from public.attendance_changes where sheet_id in(select id from public.attendance_sheets where halaqa_id='00000000-0000-0000-0000-0000000080d1') and revision=3),'late','audit keeps previous status');
select is((select after_value->'entries'->0->>'status' from public.attendance_changes where sheet_id in(select id from public.attendance_sheets where halaqa_id='00000000-0000-0000-0000-0000000080d1') and revision=3),'excused','audit keeps next status');
select throws_ok($$select public.save_center_attendance('students','00000000-0000-0000-0000-0000000080d1','2999-01-01','',false,0,'[]')$$,'22023','invalid_date','future date rejected');
reset role;

select pg_temp.act_as('00000000-0000-0000-0000-0000000080b2');
select is((select count(*)::int from public.attendance_sheets where scope_key='00000000-0000-0000-0000-0000000080d1'),0,'other teacher cannot read sheet');
select is((select count(*)::int from public.attendance_changes where sheet_id in(select id from public.attendance_sheets where scope_key='00000000-0000-0000-0000-0000000080d1')),0,'other teacher cannot read audit');
reset role;

select pg_temp.act_as('00000000-0000-0000-0000-00000000800a');
select lives_ok($$select public.save_center_attendance('staff',null,'1900-01-01','',true,0,
 (select jsonb_agg(jsonb_build_object('id',p.id,'status','late')) from public.profiles p where
 (p.role='teacher' and exists(select 1 from public.teachers t where t.id=p.id and t.is_active)) or
 (p.role='supervisor' and exists(select 1 from public.supervisors s where s.id=p.id and s.is_active))))$$,'admin completes staff without activity');
select is((select status::text from public.attendance_entries where sheet_id in(select id from public.attendance_sheets where kind='staff' and attendance_date='1900-01-01') and participant_key='00000000-0000-0000-0000-0000000080f1'),'late','supervisor attendance recorded');
reset role;

select pg_temp.act_as('00000000-0000-0000-0000-0000000080f1');
select is((select count(*)::int from public.attendance_sheets where scope_key='00000000-0000-0000-0000-0000000080d1'),0,'supervisor has no new attendance access');
select throws_ok($$select pg_temp.save_student(3,'present',true,'مراجعة')$$,'42501','forbidden','supervisor cannot record attendance');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000080c1');
select is((select count(*)::int from public.attendance_entries where participant_key='00000000-0000-0000-0000-0000000080e1'),0,'student cannot read attendance');
select throws_ok($$select pg_temp.save_student(3,'present',true,'مراجعة')$$,'42501','forbidden','student cannot record attendance');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-000000008099');
select throws_ok($$select pg_temp.save_student(3,'present',true,'مراجعة')$$,'42501','forbidden','missing profile cannot call definer');
reset role;
set local role anon;
select throws_ok($$select * from public.attendance_sheets$$,'42501',null,'anon cannot read');
select throws_ok($$select pg_temp.save_student(3,'present',true,'مراجعة')$$,'42501',null,'anon cannot execute RPC');
reset role;

select pg_temp.act_as('00000000-0000-0000-0000-00000000800a');
reset role;
update public.students set halaqa_id='00000000-0000-0000-0000-0000000080d2',full_name='اسم جديد' where id='00000000-0000-0000-0000-0000000080e1';
delete from public.students where id='00000000-0000-0000-0000-0000000080e1';
delete from auth.users where id='00000000-0000-0000-0000-0000000080f1';
select is((select full_name from public.attendance_entries where participant_key='00000000-0000-0000-0000-0000000080e1'),'طالب أول','student snapshot survives rename move and deletion');
select is((select full_name from public.attendance_entries where participant_key='00000000-0000-0000-0000-0000000080f1'),'مشرف الحضور','staff snapshot survives account deletion');
select pg_temp.act_as('00000000-0000-0000-0000-0000000080b1');
select lives_ok($$select pg_temp.save_student(3,'present',true,'حفظ')$$,'historical roster remains editable after student deletion');
reset role;
update public.teachers set is_active=false where id='00000000-0000-0000-0000-0000000080b1';
select pg_temp.act_as('00000000-0000-0000-0000-0000000080b1');
select is((select count(*)::int from public.attendance_sheets where scope_key='00000000-0000-0000-0000-0000000080d1'),0,'deactivated teacher cannot read');
select throws_ok($$select pg_temp.save_student(4,'present',true,'حفظ')$$,'42501','forbidden','deactivated teacher cannot save');
reset role;
update public.teachers set is_active=true where id='00000000-0000-0000-0000-0000000080b1';
delete from public.halaqa_teachers where teacher_id='00000000-0000-0000-0000-0000000080b1';
select pg_temp.act_as('00000000-0000-0000-0000-0000000080b1');
select is((select count(*)::int from public.attendance_sheets where scope_key='00000000-0000-0000-0000-0000000080d1'),0,'removing assignment revokes historical access');
reset role;

select * from finish();
rollback;
