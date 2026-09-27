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
import { staffEmail } from "@/features/auth/credentials";
import { authorize } from "@/features/auth/session";
import { resetPasswordSchema } from "@/features/teachers/schemas";
import { createSupervisorSchema, readSupervisorForm, updateSupervisorSchema } from "./schemas";

const DUPLICATE_ID = "يوجد حساب إداري أو محفّظ أو مشرف بنفس رقم الهوية";
const NOT_FOUND = "المشرف غير موجود";

function revalidateSupervisorViews() {
  revalidatePath("/admin/supervisors");
  revalidatePath("/supervisor", "layout");
}

function isEmailTaken(error: { code?: string; status?: number } | null) {
  return error?.code === "email_exists" || error?.code === "user_already_exists" || error?.status === 422;
}

export async function createSupervisorAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);

  const parsed = createSupervisorSchema.safeParse(readSupervisorForm(formData));
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);
  const input = parsed.data;

  const admin = createAdminClient();
  const { data: created, error } = await admin.auth.admin.createUser({
    email: staffEmail(input.nationalId),
    password: input.password,
    email_confirm: true,
    app_metadata: { role: "supervisor" },
    user_metadata: { full_name: input.fullName },
  });
  if (error || !created.user) {
    if (isEmailTaken(error)) return actionError(INVALID_INPUT, { nationalId: [DUPLICATE_ID] });
    return actionError(UNEXPECTED_ERROR);
  }
  const userId = created.user.id;

  const { error: profileError } = await admin
    .from("profiles")
    .insert({ id: userId, role: "supervisor", national_id: input.nationalId, full_name: input.fullName });
  const supervisorError =
    profileError ??
    (await admin.from("supervisors").insert({ id: userId, phone: input.phone, stages: input.stages })).error;
  if (supervisorError) {
    // Deleting the auth user cascades to any rows created above.
    await admin.auth.admin.deleteUser(userId);
    return actionError(dbErrorMessage(supervisorError));
  }

  revalidateSupervisorViews();
  return { ok: true, message: "تم إنشاء حساب المشرف" };
}

export async function updateSupervisorAction(
  supervisorId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(supervisorId).success) return actionError(UNEXPECTED_ERROR);

  const parsed = updateSupervisorSchema.safeParse(readSupervisorForm(formData));
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);
  const input = parsed.data;

  const admin = createAdminClient();
  const { data: current } = await admin
    .from("profiles")
    .select("national_id")
    .eq("id", supervisorId)
    .eq("role", "supervisor")
    .maybeSingle();
  if (!current) return actionError(NOT_FOUND);

  if (current.national_id !== input.nationalId) {
    const { error } = await admin.auth.admin.updateUserById(supervisorId, { email: staffEmail(input.nationalId) });
    if (error) {
      if (isEmailTaken(error)) return actionError(INVALID_INPUT, { nationalId: [DUPLICATE_ID] });
      return actionError(UNEXPECTED_ERROR);
    }
  }

  const { error: profileError } = await admin
    .from("profiles")
    .update({ full_name: input.fullName, national_id: input.nationalId })
    .eq("id", supervisorId);
  if (profileError) return actionError(dbErrorMessage(profileError));

  const { error: supervisorError } = await admin
    .from("supervisors")
    .update({ phone: input.phone, stages: input.stages, is_active: input.isActive })
    .eq("id", supervisorId);
  if (supervisorError) return actionError(dbErrorMessage(supervisorError));

  revalidateSupervisorViews();
  return { ok: true, message: "تم حفظ التعديلات" };
}

export async function resetSupervisorPasswordAction(
  supervisorId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(supervisorId).success) return actionError(UNEXPECTED_ERROR);

  const parsed = resetPasswordSchema.safeParse({ password: formData.get("password") });
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  const admin = createAdminClient();
  const { data: supervisor } = await admin.from("supervisors").select("id").eq("id", supervisorId).maybeSingle();
  if (!supervisor) return actionError(NOT_FOUND);

  const { error } = await admin.auth.admin.updateUserById(supervisorId, { password: parsed.data.password });
  if (error) return actionError(UNEXPECTED_ERROR);

  return { ok: true, message: "تم تعيين كلمة المرور الجديدة" };
}

export async function deleteSupervisorAction(supervisorId: string): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(supervisorId).success) return actionError(UNEXPECTED_ERROR);

  const admin = createAdminClient();
  const { data: supervisor } = await admin.from("supervisors").select("id").eq("id", supervisorId).maybeSingle();
  if (!supervisor) return actionError(NOT_FOUND);

  // Cascades to profiles → supervisors.
  const { error } = await admin.auth.admin.deleteUser(supervisorId);
  if (error) return actionError(UNEXPECTED_ERROR);

  revalidateSupervisorViews();
  return { ok: true, message: "تم حذف المشرف" };
}
