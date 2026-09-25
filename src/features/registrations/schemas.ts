import { z } from "zod";

import { optionalGuardianId } from "@/features/students/schemas";
import { fullNameSchema, optionalBirthDate, optionalPhone, optionalUuid } from "@/lib/form-fields";

const requiredText = (min: number, max: number, requiredMessage: string, maxMessage: string) =>
  z
    .string({ error: requiredMessage })
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(1, requiredMessage).min(min, "قصير جداً").max(max, maxMessage));

export const registrationFormSchema = z.object({
  // Step 1 — student
  fullName: fullNameSchema.refine((v) => v.split(" ").length >= 3, "أدخل الاسم الثلاثي على الأقل"),
  birthDate: optionalBirthDate.refine((v) => v !== null, "تاريخ الميلاد مطلوب"),
  stage: z.enum(["primary", "preparatory", "secondary"], { error: "اختر المرحلة الدراسية" }),
  // Step 2 — guardian
  guardianName: requiredText(2, 120, "اسم ولي الأمر مطلوب", "الاسم طويل جداً"),
  guardianNationalId: optionalGuardianId.refine((v) => v !== null, "هوية ولي الأمر مطلوبة"),
  guardianRelation: requiredText(2, 30, "صلة القرابة مطلوبة", "صلة القرابة طويلة جداً"),
  guardianPhone: optionalPhone.refine((v) => v !== null, "رقم جوال ولي الأمر مطلوب"),
});

export type RegistrationField = keyof z.input<typeof registrationFormSchema>;

/** Wizard steps, in order; each lists the form fields it owns. */
export const REGISTRATION_STEPS = [
  { title: "معلومات الطالب", fields: ["fullName", "birthDate", "stage"] },
  { title: "معلومات ولي الأمر", fields: ["guardianName", "guardianNationalId", "guardianRelation", "guardianPhone"] },
] as const satisfies readonly { title: string; fields: readonly RegistrationField[] }[];

export function readRegistrationForm(formData: FormData) {
  return {
    fullName: formData.get("fullName"),
    birthDate: formData.get("birthDate"),
    stage: formData.get("stage") || undefined,
    guardianName: formData.get("guardianName"),
    guardianNationalId: formData.get("guardianNationalId"),
    guardianRelation: formData.get("guardianRelation"),
    guardianPhone: formData.get("guardianPhone"),
  };
}

/** Field errors for one step only (used to validate before moving forward). */
export function stepErrors(formData: FormData, step: number): Record<string, string[]> {
  const result = registrationFormSchema.safeParse(readRegistrationForm(formData));
  if (result.success) return {};
  const all = z.flattenError(result.error).fieldErrors as Record<string, string[] | undefined>;
  const fields: readonly string[] = REGISTRATION_STEPS[step]?.fields ?? [];
  return Object.fromEntries(fields.flatMap((f) => (all[f]?.length ? [[f, all[f]]] : [])));
}

/** Index of the first step containing any of the given field errors, or -1. */
export function firstStepWithErrors(fieldErrors: Record<string, unknown> | undefined): number {
  if (!fieldErrors) return -1;
  return REGISTRATION_STEPS.findIndex((step) =>
    step.fields.some((f) => {
      const value = fieldErrors[f];
      return Array.isArray(value) ? value.length > 0 : Boolean(value);
    }),
  );
}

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
