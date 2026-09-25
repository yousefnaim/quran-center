-- Student fields from the center's roster sheet: guardian details, study stage
-- (including drop-outs) and memorization progress markers.

create type public.study_stage as enum ('primary', 'preparatory', 'secondary', 'dropped_out');

alter table public.students
  add column guardian_name text
    check (guardian_name is null or char_length(btrim(guardian_name)) between 2 and 120),
  add column guardian_national_id text
    check (guardian_national_id is null or guardian_national_id ~ '^[0-9]{9}$'),
  add column guardian_relation text
    check (guardian_relation is null or char_length(btrim(guardian_relation)) between 2 and 30),
  add column stage public.study_stage,
  -- Juz number of the last full review (سرد), 1–30.
  add column last_recitation_juz smallint
    check (last_recitation_juz is null or last_recitation_juz between 1 and 30),
  -- Surah name of the latest milestone (آخر إنجاز).
  add column last_achievement text
    check (last_achievement is null or char_length(btrim(last_achievement)) between 1 and 60);

create index students_stage_idx on public.students (stage);
