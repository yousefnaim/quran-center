import { z } from "zod";

import { fullNameSchema, optionalBirthDate, optionalPhone, optionalUuid } from "@/lib/form-fields";

export const registrationFormSchema = z.object({
  fullName: fullNameSchema,
  birthDate: optionalBirthDate.refine((v) => v !== null, "تاريخ الميلاد مطلوب"),
  guardianPhone: optionalPhone.refine((v) => v !== null, "رقم هاتف ولي الأمر مطلوب"),
});

export const approveRegistrationSchema = z.object({
  halaqaId: optionalUuid,
});

export const rejectRegistrationSchema = z.object({
  reason: z
    .string()
    .optional()
    .nullable()
    .transform((v) => v?.trim() || null)
    .pipe(z.string().max(300, "السبب طويل جداً").nullable()),
});
