import { z } from "zod";

const ARABIC_INDIC_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g;

/**
 * Invisible bidi/format marks that keyboards and copy-paste (WhatsApp, contacts)
 * insert around numbers in RTL text: ZWSP..RLM, ALM, embeddings, isolates, BOM.
 */
const INVISIBLE_MARKS = /[\u200B-\u200F\u061C\u202A-\u202E\u2066-\u2069\uFEFF]/g;

/** Converts Arabic-Indic digits (٠-٩ / ۰-۹) to ASCII and drops invisible marks; keeps spaces. */
export function toAsciiDigits(value: string): string {
  return value.replace(INVISIBLE_MARKS, "").replace(ARABIC_INDIC_DIGITS, (d) => String((d.charCodeAt(0) & 0xf) % 10));
}

/** Converts Arabic-Indic digits (٠-٩ / ۰-۹) to ASCII and strips whitespace and invisible marks. */
export function normalizeDigits(value: string): string {
  return toAsciiDigits(value).replace(/\s+/g, "");
}

export const NATIONAL_ID_PATTERN = /^[0-9]{9}$/;

export function isValidNationalId(value: string): boolean {
  return NATIONAL_ID_PATTERN.test(value);
}

export const nationalIdSchema = z
  .string({ error: "رقم الهوية مطلوب" })
  .transform(normalizeDigits)
  .pipe(z.string().regex(NATIONAL_ID_PATTERN, "رقم الهوية يجب أن يتكون من 9 أرقام"));
