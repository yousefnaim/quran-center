import { z } from "zod";

import { normalizeDigits } from "./national-id";

/** Empty form strings become null; everything else is trimmed. */
export const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

/**
 * Palestinian mobile numbers: local 059/056 + 7 digits (10 total), or
 * international 970/972 + 9 digits (12 total). A leading "+" is accepted and dropped.
 */
export const MOBILE_PATTERN = /^(05[69][0-9]{7}|97[02][0-9]{9})$/;

export function mobileError(value: string): string | null {
  if (MOBILE_PATTERN.test(value)) return null;
  if (/[^0-9]/.test(value)) return "رقم الجوال يجب أن يحتوي على أرقام فقط";
  if (/^05[69]/.test(value)) return `الرقم الذي يبدأ بـ ${value.slice(0, 3)} يجب أن يتكون من 10 أرقام`;
  if (/^97[02]/.test(value)) return `الرقم الذي يبدأ بـ ${value.slice(0, 3)} يجب أن يتكون من 12 رقماً`;
  return "رقم الجوال يجب أن يبدأ بـ 059 أو 056 أو 970 أو 972";
}

export const optionalPhone = z
  .string()
  .optional()
  .nullable()
  .transform((v) => (v ? normalizeDigits(v).replace(/[-()]/g, "").replace(/^\+/, "") : ""))
  .superRefine((v, ctx) => {
    const message = v === "" ? null : mobileError(v);
    if (message) ctx.addIssue({ code: "custom", message });
  })
  .transform((v) => (v === "" ? null : v));

/** `YYYY-MM-DD` from <input type="date">, not in the future. */
export const optionalBirthDate = z
  .string()
  .optional()
  .nullable()
  .transform((v) => v || null)
  .refine((v) => v === null || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), "تاريخ غير صالح")
  .refine((v) => v === null || (v > "1920-01-01" && new Date(v) <= new Date()), "تاريخ الميلاد غير منطقي");

export const optionalUuid = z
  .string()
  .optional()
  .nullable()
  .transform((v) => v || null)
  .pipe(z.uuid("قيمة غير صالحة").nullable());

export const fullNameSchema = z
  .string({ error: "الاسم مطلوب" })
  .transform((v) => v.trim().replace(/\s+/g, " "))
  .pipe(z.string().min(1, "الاسم مطلوب").min(2, "الاسم قصير جداً").max(120, "الاسم طويل جداً"));
