import { z } from "zod";

import { nationalIdSchema, toAsciiDigits } from "@/lib/national-id";

export const PASSWORD_MIN_LENGTH = 6;

/** New passwords are stored in canonical form (same rule as normalizePassword in credentials.ts). */
export const passwordSchema = z
  .string({ error: "كلمة المرور مطلوبة" })
  .transform((v) => toAsciiDigits(v).trim())
  .pipe(
    z
      .string()
      .min(PASSWORD_MIN_LENGTH, `كلمة المرور يجب ألا تقل عن ${PASSWORD_MIN_LENGTH} أحرف`)
      .max(72, "كلمة المرور طويلة جداً"),
  );

export const staffLoginSchema = z.object({
  nationalId: nationalIdSchema,
  password: z.string().min(1, "كلمة المرور مطلوبة"),
});

export const studentLoginSchema = z.object({
  nationalId: nationalIdSchema,
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "أدخل كلمة المرور الحالية"),
    newPassword: passwordSchema,
    confirmPassword: z.string().transform((v) => toAsciiDigits(v).trim()),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "كلمتا المرور غير متطابقتين",
  });
