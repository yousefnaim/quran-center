import { STAGE_LABELS } from "@/lib/labels";

/** Student columns a student may propose changes to (mirrors the DB CHECK on `changes`). */
export const EDITABLE_FIELDS = [
  "full_name",
  "birth_date",
  "stage",
  "guardian_name",
  "guardian_national_id",
  "guardian_relation",
  "guardian_phone",
] as const;

export type EditableField = (typeof EDITABLE_FIELDS)[number];
export type EditableValues = Record<EditableField, string | null>;
export type EditChanges = Partial<EditableValues>;

export const FIELD_LABELS: Record<EditableField, string> = {
  full_name: "الاسم",
  birth_date: "تاريخ الميلاد",
  stage: "المرحلة",
  guardian_name: "اسم ولي الأمر",
  guardian_national_id: "هوية ولي الأمر",
  guardian_relation: "صلة القرابة",
  guardian_phone: "هاتف ولي الأمر",
};

/** Fields a complete student profile is expected to have. */
export const EXPECTED_FIELDS: readonly EditableField[] = EDITABLE_FIELDS;

/** Fields rendered left-to-right (numbers and IDs). */
export const LTR_FIELDS: ReadonlySet<EditableField> = new Set(["birth_date", "guardian_national_id", "guardian_phone"]);

export function pickEditable(row: { [K in EditableField]: string | null }): EditableValues {
  return Object.fromEntries(EDITABLE_FIELDS.map((f) => [f, row[f] ?? null])) as EditableValues;
}

/** Only the fields whose value actually changed. */
export function diffEditable(current: EditableValues, next: EditableValues): EditChanges {
  const changes: EditChanges = {};
  for (const field of EDITABLE_FIELDS) {
    if ((current[field] ?? null) !== (next[field] ?? null)) changes[field] = next[field] ?? null;
  }
  return changes;
}

/** Narrows the untyped `changes` JSON from the database to known fields. */
export function parseChanges(value: unknown): EditChanges {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const changes: EditChanges = {};
  for (const field of EDITABLE_FIELDS) {
    if (field in value) {
      const v = (value as Record<string, unknown>)[field];
      changes[field] = typeof v === "string" ? v : null;
    }
  }
  return changes;
}

export function missingFields(values: EditableValues): EditableField[] {
  return EXPECTED_FIELDS.filter((f) => !values[f]);
}

export function formatFieldValue(field: EditableField, value: string | null | undefined): string {
  if (!value) return "—";
  if (field === "stage") return STAGE_LABELS[value as keyof typeof STAGE_LABELS] ?? value;
  // birth_date stays ISO (yyyy-mm-dd): it renders in LTR rows, where a locale-formatted date scrambles.
  return value;
}
