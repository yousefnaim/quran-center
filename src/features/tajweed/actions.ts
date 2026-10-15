"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { rejectEditSchema } from "@/features/profile-edits/schemas";
import { authorize } from "@/features/auth/session";
import {
  actionError,
  dbErrorMessage,
  FORBIDDEN,
  INVALID_INPUT,
  UNEXPECTED_ERROR,
  type ActionResult,
} from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import {
  courseChanges,
  enrollmentSchema,
  parseAttendanceForm,
  parseCourseForm,
  parseCourseUpdateRequest,
  removalRequestSchema,
} from "./schemas";

const COURSE_NOT_FOUND = "الدورة غير موجودة";
const ALREADY_REVIEWED = "تمت مراجعة هذا الطلب مسبقاً";

function revalidateCourseViews() {
  revalidatePath("/admin", "layout");
  revalidatePath("/teacher", "layout");
  revalidatePath("/supervisor", "layout");
  revalidatePath("/student");
}

const isUuid = (value: string) => z.uuid().safeParse(value).success;

// -----------------------------------------------------------------------------
// Admin: courses and enrollment
// -----------------------------------------------------------------------------

async function saveCourse(courseId: string | null, formData: FormData): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (courseId && !isUuid(courseId)) return actionError(UNEXPECTED_ERROR);

  const parsed = parseCourseForm(formData);
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);
  const input = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_tajweed_course", {
    p_id: courseId ?? undefined,
    p_name: input.name,
    p_level: input.level,
    p_location: input.location,
    p_days: input.days,
    p_start_time: input.startTime,
    p_end_time: input.endTime,
    p_start_date: input.startDate,
    p_end_date: input.endDate,
    p_notes: input.notes ?? "",
    p_teacher_ids: input.teacherIds,
  });
  if (error) {
    if (error.code === "23505") return actionError(INVALID_INPUT, { name: ["يوجد دورة بنفس الاسم"] });
    if (error.message === "course_not_found") return actionError(COURSE_NOT_FOUND);
    return actionError(dbErrorMessage(error));
  }

  revalidateCourseViews();
  return { ok: true, message: courseId ? "تم حفظ التعديلات" : "تمت إضافة الدورة" };
}

export async function createCourseAction(_prev: ActionResult | null, formData: FormData) {
  return saveCourse(null, formData);
}

export async function updateCourseAction(courseId: string, _prev: ActionResult | null, formData: FormData) {
  return saveCourse(courseId, formData);
}

export async function deleteCourseAction(courseId: string): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(courseId)) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { data, error } = await supabase.from("tajweed_courses").delete().eq("id", courseId).select("id");
  if (error) {
    // Exam records reference the course (on delete restrict).
    if (error.code === "23503") return actionError("لا يمكن حذف الدورة لأن لها اختبارات مسجّلة");
    return actionError(dbErrorMessage(error));
  }
  if (!data.length) return actionError(COURSE_NOT_FOUND);

  revalidateCourseViews();
  return { ok: true, message: "تم حذف الدورة" };
}

async function setEnrollments(courseId: string, add: string[], remove: string[]): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_tajweed_enrollments", {
    p_course_id: courseId,
    p_add: add,
    p_remove: remove,
  });
  if (error) {
    if (error.message === "course_not_found") return actionError(COURSE_NOT_FOUND);
    return actionError(dbErrorMessage(error));
  }
  revalidateCourseViews();
  return { ok: true };
}

export async function enrollStudentsAction(
  courseId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(courseId)) return actionError(UNEXPECTED_ERROR);

  const parsed = enrollmentSchema.safeParse({ studentIds: formData.getAll("studentIds") });
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  const result = await setEnrollments(courseId, parsed.data.studentIds, []);
  if (!result.ok) return result;
  const count = parsed.data.studentIds.length;
  return { ok: true, message: count === 1 ? "تمت إضافة الطالب إلى الدورة" : `تمت إضافة ${count} طلاب إلى الدورة` };
}

export async function unenrollStudentAction(courseId: string, studentId: string): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(courseId) || !isUuid(studentId)) return actionError(UNEXPECTED_ERROR);

  const result = await setEnrollments(courseId, [], [studentId]);
  return result.ok ? { ok: true, message: "تمت إزالة الطالب من الدورة" } : result;
}

// -----------------------------------------------------------------------------
// Teacher (and admin): attendance
// -----------------------------------------------------------------------------

const ATTENDANCE_ERRORS: Record<string, string> = {
  date_out_of_range: "التاريخ خارج فترة الدورة",
  not_a_session_day: "هذا اليوم ليس من أيام الدورة",
  future_date: "لا يمكن تسجيل حضور جلسة لم تأتِ بعد",
  course_not_found: COURSE_NOT_FOUND,
};

export async function recordAttendanceAction(
  courseId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("admin", "teacher");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(courseId)) return actionError(UNEXPECTED_ERROR);

  const parsed = parseAttendanceForm(formData);
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return actionError(fieldErrors.entries?.[0] ?? INVALID_INPUT, fieldErrors);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("record_tajweed_attendance", {
    p_course_id: courseId,
    p_session_date: parsed.data.sessionDate,
    p_entries: parsed.data.entries,
  });
  if (error) {
    if (ATTENDANCE_ERRORS[error.message]) return actionError(ATTENDANCE_ERRORS[error.message]);
    if (error.code === "23503") return actionError("أحد الطلاب لم يعد مسجّلاً في الدورة، حدّث الصفحة");
    return actionError(dbErrorMessage(error));
  }

  revalidateCourseViews();
  return { ok: true, message: "تم حفظ الحضور" };
}

// -----------------------------------------------------------------------------
// Teacher: requests
// -----------------------------------------------------------------------------

export async function requestCourseUpdateAction(
  courseId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("teacher");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(courseId)) return actionError(UNEXPECTED_ERROR);

  const parsed = parseCourseUpdateRequest(formData);
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  const supabase = await createClient();
  // RLS hides courses the teacher does not run.
  const { data: course } = await supabase
    .from("tajweed_courses")
    .select("location, days, start_time, end_time, start_date, end_date, notes")
    .eq("id", courseId)
    .maybeSingle();
  if (!course) return actionError(COURSE_NOT_FOUND);

  const changes = courseChanges(course, parsed.data);
  if (Object.keys(changes).length === 0) return actionError("لم تغيّر أي بيانات");

  // One open change request per course: resubmitting replaces it.
  const { data: pending } = await supabase
    .from("tajweed_course_requests")
    .select("id")
    .eq("course_id", courseId)
    .eq("kind", "update_course")
    .eq("status", "pending")
    .maybeSingle();

  const values = { payload: changes, reason: parsed.data.reason };
  const { error } = pending
    ? await supabase.from("tajweed_course_requests").update(values).eq("id", pending.id)
    : await supabase
        .from("tajweed_course_requests")
        .insert({ ...values, kind: "update_course", course_id: courseId, requested_by: user.id });
  if (error) {
    if (error.code === "23505") return actionError("يوجد طلب تعديل آخر لهذه الدورة بانتظار الاعتماد");
    return actionError(dbErrorMessage(error));
  }

  revalidateCourseViews();
  return { ok: true, message: "أُرسل طلب التعديل للإدارة" };
}

export async function requestStudentRemovalAction(
  courseId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("teacher");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(courseId)) return actionError(UNEXPECTED_ERROR);

  const parsed = removalRequestSchema.safeParse({
    studentId: formData.get("studentId"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  const supabase = await createClient();
  const { error } = await supabase.from("tajweed_course_requests").insert({
    kind: "remove_student",
    course_id: courseId,
    student_id: parsed.data.studentId,
    reason: parsed.data.reason,
    requested_by: user.id,
  });
  if (error) {
    if (error.code === "23505") return actionError("طلب إزالة هذا الطالب بانتظار الاعتماد مسبقاً");
    return actionError(dbErrorMessage(error));
  }

  revalidateCourseViews();
  return { ok: true, message: "أُرسل طلب الإزالة للإدارة" };
}

/** Teacher withdraws one of their own pending requests. */
export async function cancelTajweedRequestAction(requestId: string): Promise<ActionResult> {
  const user = await authorize("teacher");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(requestId)) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tajweed_course_requests")
    .delete()
    .eq("id", requestId)
    .eq("status", "pending")
    .select("id");
  if (error) return actionError(dbErrorMessage(error));
  if (!data.length) return actionError("لم يعد الطلب قيد المراجعة");

  revalidateCourseViews();
  return { ok: true, message: "تم إلغاء الطلب" };
}

// -----------------------------------------------------------------------------
// Admin: review
// -----------------------------------------------------------------------------

export async function approveTajweedRequestAction(requestId: string): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(requestId)) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { error } = await supabase.rpc("approve_tajweed_request", { p_request_id: requestId });
  if (error) {
    if (error.message === "request_not_pending") return actionError(ALREADY_REVIEWED);
    if (error.message === "course_not_found") return actionError("الدورة لم تعد موجودة، ارفض الطلب");
    if (["23514", "22P02", "22007", "22008"].includes(error.code)) {
      return actionError("بعض القيم في الطلب غير صالحة، ارفضه مع ذكر السبب");
    }
    return actionError(dbErrorMessage(error));
  }

  revalidateCourseViews();
  return { ok: true, message: "تم اعتماد الطلب" };
}

export async function rejectTajweedRequestAction(
  requestId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!isUuid(requestId)) return actionError(UNEXPECTED_ERROR);

  const parsed = rejectEditSchema.safeParse({ reason: formData.get("reason") });
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tajweed_course_requests")
    .update({
      status: "rejected",
      rejection_reason: parsed.data.reason,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", requestId)
    .eq("status", "pending")
    .select("id");
  if (error) return actionError(dbErrorMessage(error));
  if (!data.length) return actionError(ALREADY_REVIEWED);

  revalidateCourseViews();
  return { ok: true, message: "تم رفض الطلب" };
}
