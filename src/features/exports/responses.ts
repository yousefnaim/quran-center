import "server-only";

import { listHalaqat } from "@/features/halaqat/queries";
import type { StudentFilters } from "@/features/students/schemas";
import { listStudents } from "@/features/students/queries";
import { getCourse, getCourseRoster } from "@/features/tajweed/queries";
import { formatDays, formatTimeRange } from "@/features/tajweed/schedule";
import { formatDate, todayStamp } from "@/lib/format";
import { buildCourseWorkbook, buildStudentsWorkbook, xlsxResponse } from "./students-workbook";

/** .xlsx of the students visible to the caller (RLS), filtered like the students page. */
export async function studentsExportResponse(filters: Partial<StudentFilters>, defaultTitle = "كشف الطلاب") {
  const [students, halaqat] = await Promise.all([listStudents(filters), listHalaqat()]);
  const teachersByHalaqa = new Map(halaqat.map((h) => [h.id, h.teachers.map((t) => t.full_name)]));

  const halaqaName =
    filters.halaqa && filters.halaqa !== "none" ? halaqat.find((h) => h.id === filters.halaqa)?.name : undefined;
  const title = halaqaName ? `طلاب ${halaqaName}` : defaultTitle;

  const buffer = await buildStudentsWorkbook(
    students.map((s) => ({
      full_name: s.full_name,
      national_id: s.national_id,
      birth_date: s.birth_date,
      guardian_phone: s.guardian_phone,
      sponsorship: s.sponsorship,
      memorized_juz: Number(s.memorized_juz),
      halaqaName: s.halaqa?.name ?? null,
      teacherNames: s.halaqa_id ? (teachersByHalaqa.get(s.halaqa_id) ?? []) : [],
      stage: s.stage,
      guardian_name: s.guardian_name,
      guardian_national_id: s.guardian_national_id,
      guardian_relation: s.guardian_relation,
      last_recitation_juz: s.last_recitation_juz,
      last_achievement: s.last_achievement,
    })),
    title,
  );

  return xlsxResponse(buffer, `${title} - ${todayStamp()}.xlsx`);
}

/** .xlsx of a course roster as the caller sees it (a supervisor gets their stages only). */
export async function courseExportResponse(courseId: string) {
  const [course, roster] = await Promise.all([getCourse(courseId), getCourseRoster(courseId)]);
  if (!course) return new Response("Not found", { status: 404 });

  const buffer = await buildCourseWorkbook(
    {
      name: course.name,
      level: course.level,
      teacherNames: course.teachers.map((t) => t.full_name),
      schedule: `${formatDays(course.days)} · ${formatTimeRange(course.start_time, course.end_time)}`,
      location: course.location,
      period: `من ${formatDate(course.start_date)} إلى ${formatDate(course.end_date)}`,
    },
    roster,
  );

  return xlsxResponse(buffer, `${course.name} - ${todayStamp()}.xlsx`);
}
