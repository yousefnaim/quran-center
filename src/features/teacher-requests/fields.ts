import { formatNumber } from "@/lib/format";
import { SPONSORSHIP_LABELS, STAGE_LABELS } from "@/lib/labels";

/** Student details a teacher can only change through an approved request (mirrors the DB guard). */
export const APPROVAL_FIELDS = [
  "full_name",
  "birth_date",
  "stage",
  "sponsorship",
  "halaqa_id",
  "guardian_name",
  "guardian_national_id",
  "guardian_relation",
  "guardian_phone",
] as const;

/** Memorization progress a teacher updates directly. */
export const PROGRESS_FIELDS = ["memorized_juz", "last_recitation_juz", "last_achievement"] as const;

export type ApprovalField = (typeof APPROVAL_FIELDS)[number];
export type ProgressField = (typeof PROGRESS_FIELDS)[number];
export type RequestField = "national_id" | ApprovalField | ProgressField;
export type RequestValue = string | number | null;
export type RequestPayload = Partial<Record<RequestField, RequestValue>>;

/** Display order for request details. */
export const REQUEST_FIELDS: readonly RequestField[] = ["national_id", ...APPROVAL_FIELDS, ...PROGRESS_FIELDS];

export const REQUEST_FIELD_LABELS: Record<RequestField, string> = {
  national_id: "رقم الهوية",
  full_name: "الاسم",
  birth_date: "تاريخ الميلاد",
  stage: "المرحلة",
  sponsorship: "الكفالة",
  halaqa_id: "الحلقة",
  guardian_name: "اسم ولي الأمر",
  guardian_national_id: "هوية ولي الأمر",
  guardian_relation: "صلة القرابة",
  guardian_phone: "هاتف ولي الأمر",
  memorized_juz: "إجمالي الحفظ (أجزاء)",
  last_recitation_juz: "آخر سرد (جزء)",
  last_achievement: "آخر إنجاز",
};

export const LTR_REQUEST_FIELDS: ReadonlySet<RequestField> = new Set([
  "national_id",
  "birth_date",
  "guardian_national_id",
  "guardian_phone",
  "memorized_juz",
  "last_recitation_juz",
]);

const same = (a: RequestValue | undefined, b: RequestValue | undefined) =>
  (a ?? null) === (b ?? null) || (a != null && b != null && String(a) === String(b));

/** Splits an edited student row into direct progress changes and changes needing approval. */
export function splitStudentChanges(
  current: Record<ApprovalField | ProgressField, RequestValue>,
  next: Record<ApprovalField | ProgressField, RequestValue>,
) {
  const details: RequestPayload = {};
  const progress: RequestPayload = {};
  for (const field of APPROVAL_FIELDS) if (!same(current[field], next[field])) details[field] = next[field] ?? null;
  for (const field of PROGRESS_FIELDS) if (!same(current[field], next[field])) progress[field] = next[field] ?? null;
  return { details, progress };
}

/** Narrows the untyped payload JSON from the database to known fields. */
export function parsePayload(value: unknown): RequestPayload {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const payload: RequestPayload = {};
  for (const field of REQUEST_FIELDS) {
    if (field in value) {
      const v = (value as Record<string, unknown>)[field];
      payload[field] = typeof v === "string" || typeof v === "number" ? v : null;
    }
  }
  return payload;
}

export function formatRequestValue(
  field: RequestField,
  value: RequestValue | undefined,
  halaqaNames: ReadonlyMap<string, string>,
): string {
  if (value === null || value === undefined || value === "") return "—";
  switch (field) {
    case "stage":
      return STAGE_LABELS[value as keyof typeof STAGE_LABELS] ?? String(value);
    case "sponsorship":
      return SPONSORSHIP_LABELS[value as keyof typeof SPONSORSHIP_LABELS] ?? String(value);
    case "halaqa_id":
      return halaqaNames.get(String(value)) ?? "حلقة محذوفة";
    case "memorized_juz":
      return formatNumber(Number(value));
    default:
      return String(value);
  }
}
