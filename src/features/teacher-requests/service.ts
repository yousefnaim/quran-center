import "server-only";

import type { Json, TablesUpdate } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { APPROVAL_FIELDS, PROGRESS_FIELDS, splitStudentChanges, type RequestPayload } from "./fields";

type StudentRow = Record<string, string | number | null>;
type JsonObject = { [key: string]: Json | undefined };

const withoutEmpty = (row: StudentRow): RequestPayload =>
  Object.fromEntries(Object.entries(row).filter(([, v]) => v !== null && v !== "")) as RequestPayload;

export type RequestOutcome =
  { ok: true; message: string } | { ok: false; message: string; field?: "nationalId" | "halaqaId" };

/** Teacher adds a student: stored as a request until the admin approves it. */
export async function requestStudentCreation(row: StudentRow & { national_id: string }): Promise<RequestOutcome> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("teacher_student_requests")
    .insert({ kind: "create", payload: withoutEmpty(row) as JsonObject });
  if (error) {
    if (error.code === "23505") {
      return { ok: false, field: "nationalId", message: "يوجد طلب إضافة لنفس رقم الهوية بانتظار الاعتماد" };
    }
    if (error.code === "42501") return { ok: false, field: "halaqaId", message: "اختر إحدى حلقاتك" };
    return { ok: false, message: "تعذّر إرسال الطلب، حاول مرة أخرى" };
  }
  return { ok: true, message: "أُرسل الطالب لإدارة المركز للاعتماد، وسيظهر في حلقتك بعد الموافقة" };
}

/**
 * Teacher edits a student: memorization progress is saved immediately; any
 * other change joins the student's pending request (created if needed).
 */
export async function requestStudentUpdate(studentId: string, current: StudentRow, next: StudentRow) {
  const pick = (row: StudentRow) =>
    Object.fromEntries([...APPROVAL_FIELDS, ...PROGRESS_FIELDS].map((f) => [f, row[f] ?? null])) as Parameters<
      typeof splitStudentChanges
    >[0];
  const { details, progress } = splitStudentChanges(pick(current), pick(next));
  const supabase = await createClient();

  if (Object.keys(progress).length > 0) {
    const { error } = await supabase
      .from("students")
      .update(progress as TablesUpdate<"students">)
      .eq("id", studentId);
    if (error) return { ok: false as const, message: "تعذّر حفظ تحديث الحفظ، حاول مرة أخرى" };
  }

  if (Object.keys(details).length > 0) {
    const { data: pending } = await supabase
      .from("teacher_student_requests")
      .select("id, payload")
      .eq("kind", "update")
      .eq("student_id", studentId)
      .eq("status", "pending")
      .maybeSingle();

    // Fields the teacher did not touch this time keep their earlier pending values.
    const payload = { ...((pending?.payload as RequestPayload | null) ?? {}), ...details } as JsonObject;
    const { error } = pending
      ? await supabase.from("teacher_student_requests").update({ payload }).eq("id", pending.id)
      : await supabase.from("teacher_student_requests").insert({ kind: "update", student_id: studentId, payload });
    if (error) {
      if (error.code === "42501") return { ok: false as const, message: "اختر إحدى حلقاتك" };
      return { ok: false as const, message: "تعذّر إرسال التعديل للاعتماد، حاول مرة أخرى" };
    }
  }

  const savedProgress = Object.keys(progress).length > 0;
  const sentDetails = Object.keys(details).length > 0;
  if (!savedProgress && !sentDetails) return { ok: false as const, message: "لم تقم بتغيير أي بيانات" };
  return {
    ok: true as const,
    message:
      savedProgress && sentDetails
        ? "حُفظ تحديث الحفظ، وأُرسلت باقي التعديلات للاعتماد"
        : savedProgress
          ? "تم حفظ تحديث الحفظ"
          : "أُرسلت التعديلات لإدارة المركز للاعتماد",
  };
}
