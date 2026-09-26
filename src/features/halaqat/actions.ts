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
import { parseHalaqaForm } from "./schemas";

async function saveHalaqa(halaqaId: string | null, formData: FormData): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (halaqaId && !z.uuid().safeParse(halaqaId).success) return actionError(UNEXPECTED_ERROR);

  const parsed = parseHalaqaForm(formData);
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_halaqa", {
    p_id: halaqaId ?? undefined,
    p_name: parsed.data.name,
    p_notes: parsed.data.notes ?? "",
    p_teacher_ids: parsed.data.teacherIds,
    // Always sent: "" clears the link, a URL sets it.
    p_whatsapp_url: parsed.data.whatsappUrl ?? "",
  });
  if (error) {
    if (error.code === "23505") return actionError(INVALID_INPUT, { name: ["يوجد حلقة بنفس الاسم"] });
    return actionError(dbErrorMessage(error));
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/teacher", "layout");
  return { ok: true, message: halaqaId ? "تم حفظ التعديلات" : "تمت إضافة الحلقة" };
}

export async function createHalaqaAction(_prev: ActionResult | null, formData: FormData) {
  return saveHalaqa(null, formData);
}

export async function updateHalaqaAction(halaqaId: string, _prev: ActionResult | null, formData: FormData) {
  return saveHalaqa(halaqaId, formData);
}

export async function deleteHalaqaAction(halaqaId: string): Promise<ActionResult> {
  const user = await authorize("admin");
  if (!user) return actionError(FORBIDDEN);
  if (!z.uuid().safeParse(halaqaId).success) return actionError(UNEXPECTED_ERROR);

  const supabase = await createClient();
  const { error } = await supabase.from("halaqat").delete().eq("id", halaqaId);
  if (error) {
    if (error.code === "23503") return actionError("لا يمكن حذف حلقة فيها طلاب، انقل الطلاب أولاً");
    return actionError(dbErrorMessage(error));
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/teacher", "layout");
  return { ok: true, message: "تم حذف الحلقة" };
}
