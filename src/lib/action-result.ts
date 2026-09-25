/**
 * Uniform return type for Server Actions consumed by client forms.
 * `fieldErrors` keys match the form field names.
 */
export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; message: string; fieldErrors?: Record<string, string[] | undefined> };

export function actionError(message: string, fieldErrors?: Record<string, string[] | undefined>): ActionResult<never> {
  return { ok: false, message, fieldErrors };
}

export const INVALID_INPUT = "يرجى مراجعة الحقول المدخلة";
export const UNEXPECTED_ERROR = "حدث خطأ غير متوقع، حاول مرة أخرى";
export const FORBIDDEN = "ليست لديك صلاحية لتنفيذ هذا الإجراء";

/** Maps common Postgres error codes returned by PostgREST to user-facing messages. */
export function dbErrorMessage(
  error: { code?: string; message?: string } | null | undefined,
  fallback = UNEXPECTED_ERROR,
): string {
  switch (error?.code) {
    case "23505":
      return "هذه القيمة مسجّلة مسبقاً";
    case "23503":
      return "لا يمكن تنفيذ العملية لوجود بيانات مرتبطة";
    case "42501":
      return FORBIDDEN;
    default:
      return fallback;
  }
}
