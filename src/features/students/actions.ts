"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  actionError,
  dbErrorMessage,
  FORBIDDEN,
  INVALID_INPUT,
  UNEXPECTED_ERROR,
  type ActionResult,
} from "@/lib/action-result";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { authorize } from "@/features/auth/session";
import { removeStudentAccount } from "@/features/auth/student-account";
import { requestStudentCreation, requestStudentUpdate } from "@/features/teacher-requests/service";
import { parseStudentForm, toStudentRow } from "./schemas";

const DUPLICATE_NATIONAL_ID = "يوجد طالب مسجّل بنفس رقم الهوية";

function revalidateStudentViews() {
  revalidatePath("/admin", "layout");
  revalidatePath("/teacher", "layout");
}

/** Teachers may only place students in halaqat they are assigned to. */
async function teacherOwnsHalaqa(teacherId: string, halaqaId: string | null) {
  if (!halaqaId) return false;
  const supabase = await createClient();
  const { data } = await supabase
    .from("halaqa_teachers")
    .select("halaqa_id")
    .eq("teacher_id", teacherId)
    .eq("halaqa_id", halaqaId)
    .maybeSingle();
  return Boolean(data);
}

export async function createStudentAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await authorize("admin", "teacher");
  if (!user) return actionError(FORBIDDEN);

  const parsed = parseStudentForm(formData);
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  if (user.role === "teacher") {
    if (!(await teacherOwnsHalaqa(user.id, parsed.data.halaqaId))) {
      return actionError(INVALID_INPUT, { halaqaId: ["اختر إحدى حلقاتك"] });
    }
    // Teachers cannot see students outside their halaqat, so check duplicates with the service role.
    const { data: existing } = await createAdminClient()
      .from("students")
      .select("id")
      .eq("national_id", parsed.data.nationalId)
      .maybeSingle();
    if (existing) return actionError(INVALID_INPUT, { nationalId: [DUPLICATE_NATIONAL_ID] });

    const outcome = await requestStudentCreation(toStudentRow(parsed.data));
    if (!outcome.ok) {
      return outcome.field
        ? actionError(INVALID_INPUT, { [outcome.field]: [outcome.message] })
        : actionError(outcome.message);
    }
    revalidateStudentViews();
    return { ok: true, message: outcome.message };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("students").insert(toStudentRow(parsed.data));
  if (error) {
    if (error.code === "23505") return actionError(INVALID_INPUT, { nationalId: [DUPLICATE_NATIONAL_ID] });
    return actionError(dbErrorMessage(error));
  }

  revalidateStudentViews();
  return { ok: true, message: "تمت إضافة الطالب بنجاح" };
}

export async function updateStudentAction(
  studentId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("admin", "teacher");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(studentId).success) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { data: current } = await supabase.from("students").select("*").eq("id", studentId).maybeSingle();
  if (!current) return actionError("الطالب غير موجود أو لا تملك صلاحية تعديله");

  // Teachers cannot change the national ID (it is the student's login).
  if (user.role === "teacher") formData.set("nationalId", current.national_id);

  const parsed = parseStudentForm(formData);
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  if (user.role === "teacher") {
    if (!(await teacherOwnsHalaqa(user.id, parsed.data.halaqaId))) {
      return actionError(INVALID_INPUT, { halaqaId: ["اختر إحدى حلقاتك"] });
    }
    // Progress is saved now; detail changes wait for the admin.
    const outcome = await requestStudentUpdate(studentId, current, toStudentRow(parsed.data));
    if (!outcome.ok) return actionError(outcome.message);
    revalidateStudentViews();
    return { ok: true, message: outcome.message };
  }

  const { error } = await supabase.from("students").update(toStudentRow(parsed.data)).eq("id", studentId);
  if (error) {
    if (error.code === "23505") return actionError(INVALID_INPUT, { nationalId: [DUPLICATE_NATIONAL_ID] });
    return actionError(dbErrorMessage(error));
  }

  // A new national ID invalidates the old login; it is recreated on next sign-in.
  if (parsed.data.nationalId !== current.national_id && current.profile_id) {
    await removeStudentAccount(createAdminClient(), current.profile_id).catch(() => undefined);
  }

  revalidateStudentViews();
  return { ok: true, message: "تم حفظ التعديلات" };
}

export async function deleteStudentAction(studentId: string): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(studentId).success) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { data: deleted, error } = await supabase
    .from("students")
    .delete()
    .eq("id", studentId)
    .select("profile_id")
    .maybeSingle();
  if (error) return actionError(dbErrorMessage(error));
  if (!deleted) return actionError("الطالب غير موجود");

  await removeStudentAccount(createAdminClient(), deleted.profile_id).catch(() => undefined);

  revalidateStudentViews();
  return { ok: true, message: "تم حذف الطالب" };
}
