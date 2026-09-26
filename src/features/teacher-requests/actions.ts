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

function revalidateRequestViews() {
  revalidatePath("/admin", "layout");
  revalidatePath("/teacher", "layout");
}

export async function approveTeacherRequestAction(requestId: string): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(requestId).success) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { error } = await supabase.rpc("approve_teacher_request", { p_request_id: requestId });
  if (error) {
    if (error.message === "request_not_pending") return actionError("تمت مراجعة هذا الطلب مسبقاً");
    if (error.message === "student_not_found") return actionError("الطالب لم يعد موجوداً، ارفض الطلب");
    if (error.code === "23505") return actionError("يوجد طالب مسجّل بنفس رقم الهوية، ارفض الطلب");
    if (["23514", "22P02", "22007", "23503"].includes(error.code)) {
      return actionError("بعض القيم في الطلب غير صالحة، ارفضه مع ذكر السبب");
    }
    return actionError(dbErrorMessage(error));
  }

  revalidateRequestViews();
  return { ok: true, message: "تم اعتماد الطلب" };
}

export async function rejectTeacherRequestAction(
  requestId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(requestId).success) return actionError(UNEXPECTED_ERROR);

  const parsed = rejectEditSchema.safeParse({ reason: formData.get("reason") });
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("teacher_student_requests")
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

  revalidateRequestViews();
  return { ok: true, message: "تم رفض الطلب" };
}

/** Teacher withdraws one of their own pending requests. */
export async function cancelTeacherRequestAction(requestId: string): Promise<ActionResult> {
  const user = await authorize("teacher");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(requestId).success) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("teacher_student_requests")
    .delete()
    .eq("id", requestId)
    .eq("status", "pending")
    .select("id");
  if (error) return actionError(dbErrorMessage(error));
  if (!data.length) return actionError("لم يعد الطلب قيد المراجعة");

  revalidateRequestViews();
  return { ok: true, message: "تم إلغاء الطلب" };
}
