"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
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
import { clearRegistrationCookie, readRegistrationNationalId } from "./registration-cookie";
import {
  approveRegistrationSchema,
  readRegistrationForm,
  registrationFormSchema,
  rejectRegistrationSchema,
} from "./schemas";

const SESSION_EXPIRED = "انتهت صلاحية الجلسة، أدخل رقم هويتك من صفحة الدخول مجدداً";

export async function submitRegistrationAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const nationalId = await readRegistrationNationalId();
  if (!nationalId) return actionError(SESSION_EXPIRED);

  const parsed = registrationFormSchema.safeParse(readRegistrationForm(formData));
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);
  if (parsed.data.guardianNationalId === nationalId) {
    return actionError(INVALID_INPUT, { guardianNationalId: ["هوية ولي الأمر يجب أن تختلف عن هوية الطالب"] });
  }

  const admin = createAdminClient();
  const { data: existingStudent } = await admin
    .from("students")
    .select("id")
    .eq("national_id", nationalId)
    .maybeSingle();
  if (existingStudent) {
    await clearRegistrationCookie();
    return actionError("رقم الهوية مسجّل مسبقاً، سجّل الدخول من صفحة الطالب");
  }

  const { error } = await admin.from("registration_requests").insert({
    national_id: nationalId,
    full_name: parsed.data.fullName,
    birth_date: parsed.data.birthDate,
    stage: parsed.data.stage,
    guardian_name: parsed.data.guardianName,
    guardian_national_id: parsed.data.guardianNationalId,
    guardian_relation: parsed.data.guardianRelation,
    guardian_phone: parsed.data.guardianPhone,
  });
  // 23505 = a pending request already exists; the status page covers it.
  if (error && error.code !== "23505") return actionError(UNEXPECTED_ERROR);

  revalidatePath("/admin", "layout");
  redirect("/register");
}

export async function leaveRegistrationAction() {
  await clearRegistrationCookie();
  redirect("/login");
}

export async function approveRegistrationAction(
  requestId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(requestId).success) return actionError(UNEXPECTED_ERROR);

  const parsed = approveRegistrationSchema.safeParse({ halaqaId: formData.get("halaqaId") });
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  const supabase = await createClient();
  const { error } = await supabase.rpc("approve_registration", {
    p_request_id: requestId,
    p_halaqa_id: parsed.data.halaqaId ?? undefined,
  });
  if (error) {
    if (error.code === "23505") return actionError("يوجد طالب مسجّل بنفس رقم الهوية");
    if (error.message === "request_not_pending") return actionError("تمت مراجعة هذا الطلب مسبقاً");
    return actionError(dbErrorMessage(error));
  }

  revalidatePath("/admin", "layout");
  return { ok: true, message: "تم اعتماد الطالب وإضافته" };
}

export async function rejectRegistrationAction(
  requestId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(requestId).success) return actionError(UNEXPECTED_ERROR);

  const parsed = rejectRegistrationSchema.safeParse({ reason: formData.get("reason") });
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("registration_requests")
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
  if (!data.length) return actionError("تمت مراجعة هذا الطلب مسبقاً");

  revalidatePath("/admin", "layout");
  return { ok: true, message: "تم رفض الطلب" };
}
