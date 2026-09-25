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

export const optionalPhone = z
  .string()
  .optional()
  .nullable()
  .transform((v) => (v ? normalizeDigits(v).replace(/[-()]/g, "") : ""))
  .pipe(
    z
      .string()
      .regex(/^(\+?[0-9]{7,15})?$/, "رقم الهاتف غير صالح")
      .transform((v) => (v === "" ? null : v)),
  );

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
  .pipe(z.string().min(2, "الاسم قصير جداً").max(120, "الاسم طويل جداً"));
