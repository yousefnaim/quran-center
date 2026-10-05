"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorize } from "@/features/auth/session";
import { createClient } from "@/lib/supabase/server";
import { actionError, FORBIDDEN, INVALID_INPUT, dbErrorMessage, type ActionResult } from "@/lib/action-result";
import { parseSheetForm } from "./schemas";

const ERRORS: Record<string, string> = {
  revision_conflict: "عدّل شخص آخر هذا الكشف. تحديث الصفحة يجلب النسخة الجديدة؛ احتفظ بتعديلاتك للمراجعة قبل التحديث.",
  roster_changed: "تغيّرت قائمة المشاركين. حدّث الصفحة قبل حفظ كشف جديد.",
  empty_roster: "لا يوجد مشاركون في الكشف",
  incomplete_sheet: "أدخل النشاط وحدد حالة جميع المشاركين",
  already_completed: "الكشف مكتمل؛ يجب حفظه مكتملًا مع حالة لكل شخص",
  invalid_date: "التاريخ غير صالح أو في المستقبل",
  halaqa_not_found: "الحلقة غير موجودة",
  invalid_entries: "بيانات الحضور غير صالحة",
};
export async function saveAttendanceAction(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = parseSheetForm(form);
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);
  const user = await authorize("admin", "teacher");
  if (!user || (parsed.data.kind === "staff" && user.role !== "admin")) return actionError(FORBIDDEN);
  const input = parsed.data;
  const db = await createClient();
  const { error } = await db.rpc("save_center_attendance", {
    p_kind: input.kind,
    p_halaqa_id: input.halaqaId!,
    p_date: input.date,
    p_activity: input.activity,
    p_completed: input.completed,
    p_revision: input.revision,
    p_entries: input.entries,
  });
  if (error) return actionError(ERRORS[error.message] ?? dbErrorMessage(error));
  revalidatePath("/admin/attendance");
  revalidatePath("/teacher/attendance");
  revalidatePath("/teacher");
  revalidatePath("/student");
  return { ok: true, message: input.completed ? "تم حفظ الكشف المكتمل" : "تم حفظ المسودة" };
}
