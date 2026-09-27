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
import { staffEmail } from "@/features/auth/credentials";
import { authorize } from "@/features/auth/session";
import { createTeacherSchema, readTeacherForm, resetPasswordSchema, updateTeacherSchema } from "./schemas";

const DUPLICATE_ID = "يوجد حساب إداري أو محفّظ أو مشرف بنفس رقم الهوية";
const NOT_FOUND = "المحفّظ غير موجود";

function revalidateTeacherViews() {
  revalidatePath("/admin", "layout");
  revalidatePath("/teacher", "layout");
}

function isEmailTaken(error: { code?: string; status?: number } | null) {
  return error?.code === "email_exists" || error?.code === "user_already_exists" || error?.status === 422;
}

export async function createTeacherAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);

  const parsed = createTeacherSchema.safeParse(readTeacherForm(formData));
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);
  const input = parsed.data;

  const admin = createAdminClient();
  const { data: created, error } = await admin.auth.admin.createUser({
    email: staffEmail(input.nationalId),
    password: input.password,
    email_confirm: true,
    app_metadata: { role: "teacher" },
    user_metadata: { full_name: input.fullName },
  });
  if (error || !created.user) {
    if (isEmailTaken(error)) return actionError(INVALID_INPUT, { nationalId: [DUPLICATE_ID] });
    return actionError(UNEXPECTED_ERROR);
  }
  const userId = created.user.id;

  const { error: profileError } = await admin
    .from("profiles")
    .insert({ id: userId, role: "teacher", national_id: input.nationalId, full_name: input.fullName });
  const teacherError = profileError ?? (await admin.from("teachers").insert({ id: userId, phone: input.phone })).error;
  if (teacherError) {
    // Deleting the auth user cascades to any rows created above.
    await admin.auth.admin.deleteUser(userId);
    return actionError(dbErrorMessage(teacherError));
  }

  if (input.halaqaIds.length > 0) {
    const supabase = await createClient();
    const { error: assignError } = await supabase.rpc("set_teacher_halaqat", {
      p_teacher_id: userId,
      p_halaqa_ids: input.halaqaIds,
    });
    if (assignError) {
      revalidateTeacherViews();
      return actionError("تم إنشاء الحساب لكن تعذّر ربط الحلقات، عدّل المحفّظ لإعادة المحاولة");
    }
  }

  revalidateTeacherViews();
  return { ok: true, message: "تم إنشاء حساب المحفّظ" };
}

export async function updateTeacherAction(
  teacherId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(teacherId).success) return actionError(UNEXPECTED_ERROR);

  const parsed = updateTeacherSchema.safeParse(readTeacherForm(formData));
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);
  const input = parsed.data;

  const admin = createAdminClient();
  const { data: current } = await admin
    .from("profiles")
    .select("national_id")
    .eq("id", teacherId)
    .eq("role", "teacher")
    .maybeSingle();
  if (!current) return actionError(NOT_FOUND);

  if (current.national_id !== input.nationalId) {
    const { error } = await admin.auth.admin.updateUserById(teacherId, { email: staffEmail(input.nationalId) });
    if (error) {
      if (isEmailTaken(error)) return actionError(INVALID_INPUT, { nationalId: [DUPLICATE_ID] });
      return actionError(UNEXPECTED_ERROR);
    }
  }

  const { error: profileError } = await admin
    .from("profiles")
    .update({ full_name: input.fullName, national_id: input.nationalId })
    .eq("id", teacherId);
  if (profileError) return actionError(dbErrorMessage(profileError));

  const { error: teacherError } = await admin
    .from("teachers")
    .update({ phone: input.phone, is_active: input.isActive })
    .eq("id", teacherId);
  if (teacherError) return actionError(dbErrorMessage(teacherError));

  const supabase = await createClient();
  const { error: assignError } = await supabase.rpc("set_teacher_halaqat", {
    p_teacher_id: teacherId,
    p_halaqa_ids: input.halaqaIds,
  });
  if (assignError) return actionError(dbErrorMessage(assignError));

  revalidateTeacherViews();
  return { ok: true, message: "تم حفظ التعديلات" };
}

export async function resetTeacherPasswordAction(
  teacherId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(teacherId).success) return actionError(UNEXPECTED_ERROR);

  const parsed = resetPasswordSchema.safeParse({ password: formData.get("password") });
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  const admin = createAdminClient();
  const { data: teacher } = await admin.from("teachers").select("id").eq("id", teacherId).maybeSingle();
  if (!teacher) return actionError(NOT_FOUND);

  const { error } = await admin.auth.admin.updateUserById(teacherId, { password: parsed.data.password });
  if (error) return actionError(UNEXPECTED_ERROR);

  return { ok: true, message: "تم تعيين كلمة المرور الجديدة" };
}

export async function deleteTeacherAction(teacherId: string): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(teacherId).success) return actionError(UNEXPECTED_ERROR);

  const admin = createAdminClient();
  const { data: teacher } = await admin.from("teachers").select("id").eq("id", teacherId).maybeSingle();
  if (!teacher) return actionError(NOT_FOUND);

  // Cascades to profiles → teachers → halaqa_teachers.
  const { error } = await admin.auth.admin.deleteUser(teacherId);
  if (error) return actionError(UNEXPECTED_ERROR);

  revalidateTeacherViews();
  return { ok: true, message: "تم حذف المحفّظ" };
}
