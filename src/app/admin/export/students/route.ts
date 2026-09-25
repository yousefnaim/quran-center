import type { NextRequest } from "next/server";

import { authorize } from "@/features/auth/session";
import { buildStudentsWorkbook, xlsxResponse } from "@/features/exports/students-workbook";
import { listHalaqat } from "@/features/halaqat/queries";
import { parseStudentFilters } from "@/features/students/schemas";
import { listStudents } from "@/features/students/queries";
import { todayStamp } from "@/lib/format";

/** GET /admin/export/students?halaqa=&sponsorship=&q= → .xlsx of the filtered roster. */
export async function GET(request: NextRequest) {
  const user = await authorize("admin");
  if (!user) return new Response("Forbidden", { status: 403 });

  const filters = parseStudentFilters(Object.fromEntries(request.nextUrl.searchParams));
  const [students, halaqat] = await Promise.all([listStudents(filters), listHalaqat()]);
  const teachersByHalaqa = new Map(halaqat.map((h) => [h.id, h.teachers.map((t) => t.full_name)]));

  const halaqaName =
    filters.halaqa && filters.halaqa !== "none" ? halaqat.find((h) => h.id === filters.halaqa)?.name : undefined;
  const title = halaqaName ? `طلاب ${halaqaName}` : "كشف الطلاب";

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
