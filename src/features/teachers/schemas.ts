import { z } from "zod";

import { passwordSchema } from "@/features/auth/schemas";
import { fullNameSchema, optionalPhone } from "@/lib/form-fields";
import { nationalIdSchema } from "@/lib/national-id";

const teacherBaseSchema = z.object({
  fullName: fullNameSchema,
  nationalId: nationalIdSchema,
  phone: optionalPhone,
  halaqaIds: z.array(z.uuid()).max(20),
});

export const createTeacherSchema = teacherBaseSchema.extend({ password: passwordSchema });

export const updateTeacherSchema = teacherBaseSchema.extend({
  isActive: z.boolean(),
});

export const resetPasswordSchema = z.object({ password: passwordSchema });

export function readTeacherForm(formData: FormData) {
  return {
    fullName: formData.get("fullName"),
    nationalId: formData.get("nationalId"),
    phone: formData.get("phone"),
    password: formData.get("password"),
    isActive: formData.get("isActive") === "on" || formData.get("isActive") === "true",
    halaqaIds: formData.getAll("halaqaIds").filter((v) => v !== ""),
  };
}
