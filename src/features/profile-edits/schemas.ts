import { z } from "zod";

import { optionalGuardianId } from "@/features/students/schemas";
import { fullNameSchema, optionalBirthDate, optionalPhone } from "@/lib/form-fields";
import { STAGE_VALUES } from "@/lib/labels";
import type { EditableValues } from "./fields";

const optionalName = (max: number, message: string) =>
  z
    .string()
    .optional()
    .nullable()
    .transform((v) => v?.trim().replace(/\s+/g, " ") || null)
    .pipe(z.string().min(2, "قصير جداً").max(max, message).nullable());

export const profileEditSchema = z
  .object({
    fullName: fullNameSchema,
    birthDate: optionalBirthDate,
    stage: z
      .enum(STAGE_VALUES, { error: "اختر المرحلة" })
      .nullable()
      .optional()
      .transform((v) => v ?? null),
    guardianName: optionalName(120, "الاسم طويل جداً"),
    guardianNationalId: optionalGuardianId,
    guardianRelation: optionalName(30, "صلة القرابة طويلة جداً"),
    guardianPhone: optionalPhone,
  })
  .transform((v): EditableValues => ({
    full_name: v.fullName,
    birth_date: v.birthDate,
    stage: v.stage,
    guardian_name: v.guardianName,
    guardian_national_id: v.guardianNationalId,
    guardian_relation: v.guardianRelation,
    guardian_phone: v.guardianPhone,
  }));

export function parseProfileEditForm(formData: FormData) {
  return profileEditSchema.safeParse({
    fullName: formData.get("fullName"),
    birthDate: formData.get("birthDate"),
    stage: formData.get("stage") || null,
    guardianName: formData.get("guardianName"),
    guardianNationalId: formData.get("guardianNationalId"),
    guardianRelation: formData.get("guardianRelation"),
    guardianPhone: formData.get("guardianPhone"),
  });
}

export const rejectEditSchema = z.object({
  reason: z
    .string()
    .optional()
    .nullable()
    .transform((v) => v?.trim() || null)
    .pipe(z.string().max(300, "السبب طويل جداً").nullable()),
});
