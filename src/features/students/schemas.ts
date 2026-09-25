import { z } from "zod";

import { fullNameSchema, optionalBirthDate, optionalPhone, optionalText, optionalUuid } from "@/lib/form-fields";
import { SPONSORSHIP_VALUES, STAGE_VALUES } from "@/lib/labels";
import { nationalIdSchema, normalizeDigits } from "@/lib/national-id";

export const memorizedJuzSchema = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((v) => (v === null || v === undefined || v === "" ? 0 : Number(normalizeDigits(String(v)))))
  .pipe(
    z
      .number({ error: "أدخل رقماً" })
      .min(0, "لا يقل عن 0")
      .max(30, "لا يزيد عن 30 جزءاً")
      .refine((v) => Number.isInteger(v * 2), "استخدم أجزاء كاملة أو أنصاف (مثل 2.5)"),
  );

export const optionalGuardianId = z
  .string()
  .optional()
  .nullable()
  .transform((v) => (v ? normalizeDigits(v) : ""))
  .pipe(
    z
      .string()
      .regex(/^([0-9]{9})?$/, "هوية ولي الأمر يجب أن تتكون من 9 أرقام")
      .transform((v) => (v === "" ? null : v)),
  );

const optionalJuzNumber = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((v) => (v === null || v === undefined || v === "" ? null : Number(normalizeDigits(String(v)))))
  .pipe(z.number({ error: "أدخل رقم جزء" }).int("رقم الجزء عدد صحيح").min(1, "من 1").max(30, "إلى 30").nullable());

export const studentFormSchema = z.object({
  fullName: fullNameSchema,
  nationalId: nationalIdSchema,
  birthDate: optionalBirthDate,
  guardianPhone: optionalPhone,
  sponsorship: z.enum(SPONSORSHIP_VALUES, { error: "اختر حالة الكفالة" }),
  memorizedJuz: memorizedJuzSchema,
  halaqaId: optionalUuid,
  guardianName: optionalText(120, "اسم ولي الأمر طويل جداً"),
  guardianNationalId: optionalGuardianId,
  guardianRelation: optionalText(30, "صلة القرابة طويلة جداً"),
  stage: z
    .enum(STAGE_VALUES, { error: "اختر المرحلة" })
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  lastRecitationJuz: optionalJuzNumber,
  lastAchievement: optionalText(60, "النص طويل جداً"),
});

export type StudentFormValues = z.input<typeof studentFormSchema>;
export type StudentInput = z.output<typeof studentFormSchema>;

export function parseStudentForm(formData: FormData) {
  return studentFormSchema.safeParse({
    fullName: formData.get("fullName"),
    nationalId: formData.get("nationalId"),
    birthDate: formData.get("birthDate"),
    guardianPhone: formData.get("guardianPhone"),
    sponsorship: formData.get("sponsorship") || "none",
    memorizedJuz: formData.get("memorizedJuz"),
    halaqaId: formData.get("halaqaId"),
    guardianName: formData.get("guardianName"),
    guardianNationalId: formData.get("guardianNationalId"),
    guardianRelation: formData.get("guardianRelation"),
    stage: formData.get("stage") || null,
    lastRecitationJuz: formData.get("lastRecitationJuz"),
    lastAchievement: formData.get("lastAchievement"),
  });
}

export function toStudentRow(input: StudentInput) {
  return {
    full_name: input.fullName,
    national_id: input.nationalId,
    birth_date: input.birthDate,
    guardian_phone: input.guardianPhone,
    sponsorship: input.sponsorship,
    memorized_juz: input.memorizedJuz,
    halaqa_id: input.halaqaId,
    guardian_name: input.guardianName,
    guardian_national_id: input.guardianNationalId,
    guardian_relation: input.guardianRelation,
    stage: input.stage,
    last_recitation_juz: input.lastRecitationJuz,
    last_achievement: input.lastAchievement,
  };
}

export const studentFiltersSchema = z.object({
  q: z
    .string()
    .optional()
    // Strip characters that carry meaning in PostgREST `or=(…)` filters.
    .transform(
      (v) =>
        normalizeDigits(v ?? "")
          .replace(/[,()%*\\"]/g, "")
          .slice(0, 60) || undefined,
    ),
  halaqa: z
    .string()
    .optional()
    .transform((v) => (v === "none" || (v && z.uuid().safeParse(v).success) ? v : undefined)),
  sponsorship: z
    .string()
    .optional()
    .transform((v) =>
      (SPONSORSHIP_VALUES as readonly string[]).includes(v ?? "")
        ? (v as (typeof SPONSORSHIP_VALUES)[number])
        : undefined,
    ),
  stage: z
    .string()
    .optional()
    .transform((v) =>
      (STAGE_VALUES as readonly string[]).includes(v ?? "") ? (v as (typeof STAGE_VALUES)[number]) : undefined,
    ),
});

export type StudentFilters = z.output<typeof studentFiltersSchema>;

/** Reads filters from `searchParams` (string | string[]) safely. */
export function parseStudentFilters(params: Record<string, string | string[] | undefined>): StudentFilters {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return studentFiltersSchema.parse({
    q: first(params.q),
    halaqa: first(params.halaqa),
    sponsorship: first(params.sponsorship),
    stage: first(params.stage),
  });
}
