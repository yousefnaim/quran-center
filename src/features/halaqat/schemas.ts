import { z } from "zod";

import { optionalText } from "@/lib/form-fields";

export const halaqaFormSchema = z.object({
  name: z
    .string({ error: "اسم الحلقة مطلوب" })
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(2, "اسم الحلقة قصير جداً").max(120, "اسم الحلقة طويل جداً")),
  notes: optionalText(500, "الملاحظات طويلة جداً"),
  teacherIds: z.array(z.uuid()).max(20, "عدد المحفّظين كبير"),
});

export type HalaqaInput = z.output<typeof halaqaFormSchema>;

export function parseHalaqaForm(formData: FormData) {
  return halaqaFormSchema.safeParse({
    name: formData.get("name"),
    notes: formData.get("notes"),
    teacherIds: formData.getAll("teacherIds").filter((v) => v !== ""),
  });
}
