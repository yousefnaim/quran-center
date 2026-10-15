"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { authorize } from "@/features/auth/session";
import { rejectEditSchema } from "@/features/profile-edits/schemas";
import {
  actionError,
  dbErrorMessage,
  FORBIDDEN,
  INVALID_INPUT,
  UNEXPECTED_ERROR,
  type ActionResult,
} from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { nominationMessage } from "./format";
import {
  examSubjectKey,
  examTypeIdSchema,
  parseExamRecordForm,
  parseExamTypeForm,
  parseNominationForm,
  toExamRecordRow,
} from "./schemas";

const TYPE_NOT_FOUND = "نوع الاختبار غير موجود";
const RECORD_NOT_FOUND = "السجل غير موجود";
const ALREADY_REVIEWED = "تمت مراجعة هذا الطلب مسبقاً";

const isUuid = (value: string) => z.uuid().safeParse(value).success;

function revalidateExamViews() {
  revalidatePath("/admin", "layout");
  revalidatePath("/teacher", "layout");
  revalidatePath("/supervisor", "layout");
  revalidatePath("/student");
}

// -----------------------------------------------------------------------------
// Admin: exam types
// -----------------------------------------------------------------------------

async function saveExamType(typeId: string | null, formData: FormData): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (typeId && !isUuid(typeId)) return actionError(UNEXPECTED_ERROR);

  const parsed = parseExamTypeForm(formData);
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);
  const row = {
    name: parsed.data.name,
    scope: parsed.data.scope,
    pass_mark: parsed.data.passMark,
    description: parsed.data.description,
  };

  const supabase = await createClient();
  const { data, error } = typeId
    ? await supabase.from("exam_types").update(row).eq("id", typeId).select("id")
    : await supabase.from("exam_types").insert(row).select("id");
  if (error) {
    if (error.code === "23505") return actionError(INVALID_INPUT, { name: ["يوجد نوع اختبار بنفس الاسم"] });
    if (error.message === "exam_type_scope_locked") {
      return actionError(INVALID_INPUT, { scope: ["لا يمكن تغيير مجال نوع له سجلات"] });
    }
    return actionError(dbErrorMessage(error));
  }
  if (!data.length) return actionError(TYPE_NOT_FOUND);

  revalidateExamViews();
  return { ok: true, message: typeId ? "تم حفظ التعديلات" : "تمت إضافة نوع الاختبار" };
}

export async function createExamTypeAction(_prev: ActionResult | null, formData: FormData) {
  return saveExamType(null, formData);
}

export async function updateExamTypeAction(typeId: string, _prev: ActionResult | null, formData: FormData) {
  return saveExamType(typeId, formData);
}

export async function setExamTypeActiveAction(typeId: string, active: boolean): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(typeId)) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("exam_types")
    .update({ is_active: active === true })
    .eq("id", typeId)
    .select("id");
  if (error) return actionError(dbErrorMessage(error));
  if (!data.length) return actionError(TYPE_NOT_FOUND);

  revalidateExamViews();
  return { ok: true, message: active ? "تم تفعيل نوع الاختبار" : "تم تعطيل نوع الاختبار" };
}

export async function deleteExamTypeAction(typeId: string): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(typeId)) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { data, error } = await supabase.from("exam_types").delete().eq("id", typeId).select("id");
  if (error) {
    if (error.code === "23503") return actionError("لا يمكن حذف نوع له سجلات، عطّله بدلاً من ذلك");
    return actionError(dbErrorMessage(error));
  }
  if (!data.length) return actionError(TYPE_NOT_FOUND);

  revalidateExamViews();
  return { ok: true, message: "تم حذف نوع الاختبار" };
}

// -----------------------------------------------------------------------------
// Nominations: the admin nominates, a teacher requests
// -----------------------------------------------------------------------------

export async function nominateStudentsAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await authorize("admin", "teacher");
  if (!user) return actionError(FORBIDDEN);
  const isAdmin = user.role === "admin";

  const typeId = examTypeIdSchema.safeParse(formData.get("examTypeId"));
  if (!typeId.success) return actionError(INVALID_INPUT, { examTypeId: ["اختر نوع الاختبار"] });

  const supabase = await createClient();
  const { data: type, error: typeError } = await supabase
    .from("exam_types")
    .select("id, scope, is_active")
    .eq("id", typeId.data)
    .maybeSingle();
  if (typeError) return actionError(dbErrorMessage(typeError));
  if (!type) return actionError(INVALID_INPUT, { examTypeId: [TYPE_NOT_FOUND] });
  if (!type.is_active) return actionError(INVALID_INPUT, { examTypeId: ["هذا النوع معطّل"] });

  const parsed = parseNominationForm(formData, type.scope);
  if (!parsed.success) return actionError(INVALID_INPUT, parsed.fieldErrors);
  const { studentIds, examDate, notes, ...subject } = parsed.data;

  // Skip students who already hold an open record for this exam (the unique index is the final guard).
  const unique = [...new Set(studentIds)];
  const { data: open, error: openError } = await supabase
    .from("student_exams")
    .select("student_id, exam_type_id, juz_count, tajweed_course_id, subject")
    .eq("exam_type_id", type.id)
    .in("student_id", unique)
    .in("status", ["requested", "candidate"]);
  if (openError) return actionError(dbErrorMessage(openError));
  const key = examSubjectKey(type.id, subject);
  const taken = new Set(open.filter((r) => examSubjectKey(r.exam_type_id, r) === key).map((r) => r.student_id));
  const fresh = unique.filter((id) => !taken.has(id));
  if (fresh.length === 0) {
    return actionError(INVALID_INPUT, { studentIds: ["كل الطلاب المحددين مرشّحون مسبقاً لهذا الاختبار"] });
  }

  const now = new Date().toISOString();
  const { error } = await supabase.from("student_exams").insert(
    fresh.map((studentId) => ({
      student_id: studentId,
      exam_type_id: type.id,
      ...subject,
      exam_date: examDate,
      notes,
      requested_by: user.id,
      ...(isAdmin
        ? { status: "candidate" as const, reviewed_by: user.id, reviewed_at: now }
        : { status: "requested" as const }),
    })),
  );
  if (error) {
    if (error.code === "23505") return actionError("رُشّح أحد الطلاب لهذا الاختبار للتو، حدّث الصفحة وأعد المحاولة");
    if (error.message === "exam_type_inactive") return actionError(INVALID_INPUT, { examTypeId: ["هذا النوع معطّل"] });
    if (error.code === "42501") return actionError("لا تملك صلاحية ترشيح أحد الطلاب المحددين");
    return actionError(dbErrorMessage(error));
  }

  revalidateExamViews();
  return { ok: true, message: nominationMessage(fresh.length, unique.length - fresh.length, !isAdmin) };
}

// -----------------------------------------------------------------------------
// Admin: records
// -----------------------------------------------------------------------------

export async function saveExamRecordAction(
  recordId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(recordId)) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { data: record, error: readError } = await supabase
    .from("student_exams")
    .select("status, exam_types(scope)")
    .eq("id", recordId)
    .maybeSingle();
  if (readError) return actionError(dbErrorMessage(readError));
  if (!record?.exam_types) return actionError(RECORD_NOT_FOUND);
  if (record.status === "requested" || record.status === "rejected") {
    return actionError("اعتمد طلب الترشيح أولاً من صفحة طلبات الاعتماد");
  }

  const parsed = parseExamRecordForm(formData, record.exam_types.scope);
  if (!parsed.success) return actionError(INVALID_INPUT, parsed.fieldErrors);

  const { error } = await supabase
    .from("student_exams")
    .update({ ...toExamRecordRow(parsed.data), reviewed_by: user.id, reviewed_at: new Date().toISOString() })
    .eq("id", recordId);
  if (error) {
    if (error.code === "23505") return actionError("يوجد ترشيح مفتوح آخر لنفس الطالب على نفس المقرّر");
    if (error.code === "23514") return actionError(INVALID_INPUT);
    return actionError(dbErrorMessage(error));
  }

  revalidateExamViews();
  return { ok: true, message: parsed.data.intent === "result" ? "تم حفظ النتيجة" : "تم حفظ الترشيح" };
}

export async function deleteExamAction(recordId: string): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(recordId)) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { data, error } = await supabase.from("student_exams").delete().eq("id", recordId).select("id");
  if (error) return actionError(dbErrorMessage(error));
  if (!data.length) return actionError(RECORD_NOT_FOUND);

  revalidateExamViews();
  return { ok: true, message: "تم حذف السجل" };
}

// -----------------------------------------------------------------------------
// Teacher requests: admin review, teacher cancel
// -----------------------------------------------------------------------------

export async function approveExamRequestAction(recordId: string): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(recordId)) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("student_exams")
    .update({ status: "candidate", reviewed_by: user.id, reviewed_at: new Date().toISOString() })
    .eq("id", recordId)
    .eq("status", "requested")
    .select("id");
  if (error) return actionError(dbErrorMessage(error));
  if (!data.length) return actionError(ALREADY_REVIEWED);

  revalidateExamViews();
  return { ok: true, message: "تم اعتماد الترشيح" };
}

export async function rejectExamRequestAction(
  recordId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(recordId)) return actionError(UNEXPECTED_ERROR);

  const parsed = rejectEditSchema.safeParse({ reason: formData.get("reason") });
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("student_exams")
    .update({
      status: "rejected",
      rejection_reason: parsed.data.reason,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", recordId)
    .eq("status", "requested")
    .select("id");
  if (error) return actionError(dbErrorMessage(error));
  if (!data.length) return actionError(ALREADY_REVIEWED);

  revalidateExamViews();
  return { ok: true, message: "تم رفض الطلب" };
}

export async function cancelExamRequestAction(recordId: string): Promise<ActionResult> {
  const user = await authorize("teacher");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(recordId)) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("student_exams")
    .delete()
    .eq("id", recordId)
    .eq("status", "requested")
    .select("id");
  if (error) return actionError(dbErrorMessage(error));
  if (!data.length) return actionError("لم يعد الطلب قيد المراجعة");

  revalidateExamViews();
  return { ok: true, message: "تم إلغاء الطلب" };
}
