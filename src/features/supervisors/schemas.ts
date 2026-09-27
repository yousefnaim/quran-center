import { z } from "zod";

import { passwordSchema } from "@/features/auth/schemas";
import { fullNameSchema, optionalPhone } from "@/lib/form-fields";
import { SUPERVISED_STAGE_VALUES } from "@/lib/labels";
import { nationalIdSchema } from "@/lib/national-id";

const supervisorBaseSchema = z.object({
  fullName: fullNameSchema,
  nationalId: nationalIdSchema,
  phone: optionalPhone,
  stages: z
    .array(z.enum(SUPERVISED_STAGE_VALUES, { error: "مرحلة غير صالحة" }))
    .min(1, "اختر مرحلة واحدة على الأقل")
    .transform((stages) => SUPERVISED_STAGE_VALUES.filter((s) => stages.includes(s))),
});

export const createSupervisorSchema = supervisorBaseSchema.extend({ password: passwordSchema });

export const updateSupervisorSchema = supervisorBaseSchema.extend({ isActive: z.boolean() });

export function readSupervisorForm(formData: FormData) {
  return {
    fullName: formData.get("fullName"),
    nationalId: formData.get("nationalId"),
    phone: formData.get("phone"),
    password: formData.get("password"),
    isActive: formData.get("isActive") === "on" || formData.get("isActive") === "true",
    stages: formData.getAll("stages").filter((v) => v !== ""),
  };
}
