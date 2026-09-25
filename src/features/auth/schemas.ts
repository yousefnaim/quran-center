import { z } from "zod";

import { nationalIdSchema } from "@/lib/national-id";

export const PASSWORD_MIN_LENGTH = 6;

export const passwordSchema = z
  .string({ error: "كلمة المرور مطلوبة" })
  .min(PASSWORD_MIN_LENGTH, `كلمة المرور يجب ألا تقل عن ${PASSWORD_MIN_LENGTH} أحرف`)
  .max(72, "كلمة المرور طويلة جداً");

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
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "كلمتا المرور غير متطابقتين",
  });
