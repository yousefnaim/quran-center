import { authorize } from "@/features/auth/session";
import { buildHalaqatWorkbook, xlsxResponse } from "@/features/exports/students-workbook";
import { listHalaqat } from "@/features/halaqat/queries";
import { todayStamp } from "@/lib/format";

/** GET /admin/export/halaqat → .xlsx of halaqat with their teachers and sizes. */
export async function GET() {
  const user = await authorize("admin");
  if (!user) return new Response("Forbidden", { status: 403 });

  const halaqat = await listHalaqat();
  const buffer = await buildHalaqatWorkbook(
    halaqat.map((h) => ({
      name: h.name,
      teacherNames: h.teachers.map((t) => t.full_name),
      student_count: h.student_count,
      notes: h.notes,
      whatsapp_url: h.whatsapp_url,
    })),
  );

  return xlsxResponse(buffer, `جدول الحلقات - ${todayStamp()}.xlsx`);
}
