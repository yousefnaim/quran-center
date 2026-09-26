import { z } from "zod";

import { optionalText } from "@/lib/form-fields";

/** Same rule as the DB CHECK on halaqat.whatsapp_url. */
export const WHATSAPP_GROUP_PATTERN = /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]{10,40}$/;

/**
 * Cleans a pasted invite link: tolerates a missing scheme, http://, "www.",
 * and trailing text or query strings that WhatsApp's share sheet appends.
 */
export function normalizeWhatsAppGroupUrl(value: string): string {
  const match = value.trim().match(/(?:https?:\/\/)?(?:www\.)?chat\.whatsapp\.com\/([A-Za-z0-9]+)/i);
  return match ? `https://chat.whatsapp.com/${match[1]}` : value.trim();
}

export const whatsappGroupUrlSchema = z
  .string()
  .optional()
  .nullable()
  .transform((v) => (v ? normalizeWhatsAppGroupUrl(v) : ""))
  .refine(
    (v) => v === "" || WHATSAPP_GROUP_PATTERN.test(v),
    "أدخل رابط دعوة قروب واتساب (https://chat.whatsapp.com/...)",
  )
  .transform((v) => (v === "" ? null : v));

export const halaqaFormSchema = z.object({
  name: z
    .string({ error: "اسم الحلقة مطلوب" })
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(2, "اسم الحلقة قصير جداً").max(120, "اسم الحلقة طويل جداً")),
  notes: optionalText(500, "الملاحظات طويلة جداً"),
  whatsappUrl: whatsappGroupUrlSchema,
  teacherIds: z.array(z.uuid()).max(20, "عدد المحفّظين كبير"),
});

export type HalaqaInput = z.output<typeof halaqaFormSchema>;

export function parseHalaqaForm(formData: FormData) {
  return halaqaFormSchema.safeParse({
    name: formData.get("name"),
    notes: formData.get("notes"),
    whatsappUrl: formData.get("whatsappUrl"),
    teacherIds: formData.getAll("teacherIds").filter((v) => v !== ""),
  });
}
