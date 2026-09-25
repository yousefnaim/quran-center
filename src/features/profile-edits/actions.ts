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
import { createClient } from "@/lib/supabase/server";
import { authorize } from "@/features/auth/session";
import { diffEditable } from "./fields";
import { getMyStudentProfile } from "./queries";
import { parseProfileEditForm, rejectEditSchema } from "./schemas";

function revalidateEditViews() {
  revalidatePath("/student");
  revalidatePath("/admin", "layout");
}

/** Student: opens (or replaces) their pending edit request. */
export async function submitProfileEditAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await authorize("student");
  if (!user) return actionError(FORBIDDEN);

  const parsed = parseProfileEditForm(formData);
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  const profile = await getMyStudentProfile(user.id);
  if (!profile) return actionError(UNEXPECTED_ERROR);

  const changes = diffEditable(profile.values, parsed.data);
  const pending = profile.latestRequest?.status === "pending" ? profile.latestRequest : null;
  const supabase = await createClient();

  if (Object.keys(changes).length === 0) {
    // Reverting every field back to the official values withdraws the request.
    if (pending) {
      await supabase.from("student_edit_requests").delete().eq("id", pending.id);
      revalidateEditViews();
      return { ok: true, message: "لا توجد تغييرات، تم سحب طلب التعديل" };
    }
    return actionError("لم تقم بتغيير أي بيانات");
  }

  const { error } = pending
    ? await supabase.from("student_edit_requests").update({ changes }).eq("id", pending.id)
    : await supabase.from("student_edit_requests").insert({ student_id: profile.id, changes });
  if (error) return actionError(dbErrorMessage(error));

  revalidateEditViews();
  return { ok: true, message: "تم إرسال التعديلات لإدارة المركز للاعتماد" };
}

export async function cancelProfileEditAction(): Promise<ActionResult> {
  const user = await authorize("student");
  if (!user) return actionError(FORBIDDEN);

  const profile = await getMyStudentProfile(user.id);
  const pending = profile?.latestRequest?.status === "pending" ? profile.latestRequest : null;
  if (!pending) return actionError("لا يوجد طلب تعديل قيد المراجعة");

  const supabase = await createClient();
  const { error } = await supabase.from("student_edit_requests").delete().eq("id", pending.id);
  if (error) return actionError(dbErrorMessage(error));

  revalidateEditViews();
  return { ok: true, message: "تم إلغاء طلب التعديل" };
}

export async function approveProfileEditAction(requestId: string): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(requestId).success) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { error } = await supabase.rpc("approve_student_edit", { p_request_id: requestId });
  if (error) {
    if (error.message === "request_not_pending") return actionError("تمت مراجعة هذا الطلب مسبقاً");
    if (error.code === "23514" || error.code === "22P02" || error.code === "22007") {
      return actionError("بعض القيم المقترحة غير صالحة، ارفض الطلب مع ذكر السبب");
    }
    return actionError(dbErrorMessage(error));
  }

  revalidateEditViews();
  return { ok: true, message: "تم اعتماد التعديلات" };
}

export async function rejectProfileEditAction(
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
    .from("student_edit_requests")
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

  revalidateEditViews();
  return { ok: true, message: "تم رفض طلب التعديل" };
}
