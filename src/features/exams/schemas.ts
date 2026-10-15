import { z } from "zod";

import { optionalText } from "@/lib/form-fields";
import { EXAM_GRADE_VALUES, EXAM_SCOPE_VALUES } from "@/lib/labels";
import { normalizeDigits } from "@/lib/national-id";
import type { ExamGrade, ExamScope, ExamSubjectColumns } from "./types";

type FieldErrors = Record<string, string[] | undefined>;
export type FormParse<T> = { success: true; data: T } | { success: false; fieldErrors: FieldErrors };

const cleanText = (v: string) => v.trim().replace(/\s+/g, " ");
/** A real calendar date: `Date.parse` alone rolls 2026-02-30 over to March 1, so require the round-trip. */
const isIsoDate = (v: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const date = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === v;
};

const wholeNumber = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} مطلوب` })
    .transform((v) => normalizeDigits(v))
    .pipe(z.string().min(1, `${label} مطلوب`).regex(/^\d+$/, `${label} يجب أن يكون رقماً صحيحاً`))
    .transform(Number)
    .pipe(z.number().min(min, `${label} من ${min} إلى ${max}`).max(max, `${label} من ${min} إلى ${max}`));

const optionalDate = z
  .string()
  .optional()
  .nullable()
  .transform((v) => v || null)
  .refine((v) => v === null || isIsoDate(v), "تاريخ غير صالح");

const requiredDate = (label: string) =>
  z
    .string({ error: `${label} مطلوب` })
    .min(1, `${label} مطلوب`)
    .refine(isIsoDate, `${label} غير صالح`);

const notesSchema = optionalText(300, "الملاحظات طويلة جداً");

function merge<A, B>(a: z.ZodSafeParseResult<A>, b: z.ZodSafeParseResult<B>): FormParse<A & B> {
  if (a.success && b.success) return { success: true, data: { ...a.data, ...b.data } };
  return {
    success: false,
    fieldErrors: {
      ...(a.success ? {} : z.flattenError(a.error).fieldErrors),
      ...(b.success ? {} : z.flattenError(b.error).fieldErrors),
    },
  };
}

// -----------------------------------------------------------------------------
// Exam types
// -----------------------------------------------------------------------------

export const examTypeSchema = z.object({
  name: z
    .string({ error: "اسم النوع مطلوب" })
    .transform(cleanText)
    .pipe(z.string().min(1, "اسم النوع مطلوب").min(2, "اسم النوع قصير جداً").max(80, "اسم النوع طويل جداً")),
  scope: z.enum(EXAM_SCOPE_VALUES, { error: "اختر مجال الاختبار" }),
  passMark: wholeNumber("علامة النجاح", 0, 100),
  description: optionalText(300, "الوصف طويل جداً"),
});

export type ExamTypeInput = z.output<typeof examTypeSchema>;

export function parseExamTypeForm(formData: FormData) {
  return examTypeSchema.safeParse({
    name: formData.get("name"),
    scope: formData.get("scope"),
    passMark: formData.get("passMark"),
    description: formData.get("description"),
  });
}

export const examTypeIdSchema = z.uuid({ error: "اختر نوع الاختبار" });

// -----------------------------------------------------------------------------
// Subject (what is examined), shaped by the type's scope
// -----------------------------------------------------------------------------

const subjectTextSchema = z
  .string({ error: "المقرّر مطلوب" })
  .transform(cleanText)
  .pipe(z.string().min(1, "المقرّر مطلوب").min(2, "المقرّر قصير جداً").max(120, "المقرّر طويل جداً"));

const NO_SUBJECT: ExamSubjectColumns = { juz_count: null, tajweed_course_id: null, subject: null };

/** Reads `juzCount` / `tajweedCourseId` / `subject` and keeps only the one the scope uses. */
export function subjectSchema(scope: ExamScope): z.ZodType<ExamSubjectColumns> {
  switch (scope) {
    case "juz":
      return z
        .object({ juzCount: wholeNumber("عدد الأجزاء", 1, 30) })
        .transform((v) => ({ ...NO_SUBJECT, juz_count: v.juzCount }));
    case "tajweed":
      return z
        .object({ tajweedCourseId: z.uuid({ error: "اختر دورة الأحكام" }) })
        .transform((v) => ({ ...NO_SUBJECT, tajweed_course_id: v.tajweedCourseId }));
    case "general":
      return z.object({ subject: subjectTextSchema }).transform((v) => ({ ...NO_SUBJECT, subject: v.subject }));
  }
}

function readSubject(formData: FormData) {
  return {
    juzCount: formData.get("juzCount"),
    tajweedCourseId: formData.get("tajweedCourseId"),
    subject: formData.get("subject"),
  };
}

/** "The same exam" for a student — mirrors the `student_exams_one_open` unique index. */
export function examSubjectKey(examTypeId: string, subject: ExamSubjectColumns): string {
  return [
    examTypeId,
    subject.juz_count ?? "",
    subject.tajweed_course_id ?? "",
    cleanText(subject.subject ?? "").toLowerCase(),
  ].join("|");
}

// -----------------------------------------------------------------------------
// Nominations
// -----------------------------------------------------------------------------

const nominationSchema = z.object({
  studentIds: z.array(z.uuid()).min(1, "اختر طالباً واحداً على الأقل").max(500, "عدد كبير من الطلاب"),
  examDate: optionalDate,
  notes: notesSchema,
});

export type NominationInput = z.output<typeof nominationSchema> & ExamSubjectColumns;

export function parseNominationForm(formData: FormData, scope: ExamScope): FormParse<NominationInput> {
  return merge(
    nominationSchema.safeParse({
      studentIds: formData.getAll("studentIds").filter((v) => v !== ""),
      examDate: formData.get("examDate"),
      notes: formData.get("notes"),
    }),
    subjectSchema(scope).safeParse(readSubject(formData)),
  );
}

// -----------------------------------------------------------------------------
// A record: candidate details or a result
// -----------------------------------------------------------------------------

const scoreSchema = z
  .string({ error: "الدرجة مطلوبة" })
  .transform((v) => normalizeDigits(v).replace(/[٫,]/g, "."))
  .pipe(
    z
      .string()
      .min(1, "الدرجة مطلوبة")
      .regex(/^\d{1,3}(\.\d{1,2})?$/, "اكتب الدرجة رقماً من 0 إلى 100"),
  )
  .transform(Number)
  .pipe(z.number().max(100, "الدرجة لا تتجاوز 100"));

const resultSchema = z
  .object({
    score: scoreSchema,
    status: z.enum(["passed", "failed"], { error: "اختر النتيجة" }),
    grade: z
      .string()
      .optional()
      .nullable()
      .transform((v) => v || null)
      .pipe(z.enum(EXAM_GRADE_VALUES, { error: "تقدير غير صالح" }).nullable()),
    examDate: requiredDate("تاريخ الاختبار"),
    notes: notesSchema,
  })
  .superRefine((v, ctx) => {
    if (v.status === "passed" && !v.grade) {
      ctx.addIssue({ code: "custom", path: ["grade"], message: "اختر تقدير الطالب" });
    }
  })
  .transform((v) => ({ ...v, grade: v.status === "passed" ? v.grade : null }));

const candidateSchema = z.object({ examDate: optionalDate, notes: notesSchema });

export type ExamRecordInput = ExamSubjectColumns &
  (
    | { intent: "candidate"; examDate: string | null; notes: string | null }
    | {
        intent: "result";
        score: number;
        status: "passed" | "failed";
        grade: ExamGrade | null;
        examDate: string;
        notes: string | null;
      }
  );

export function parseExamRecordForm(formData: FormData, scope: ExamScope): FormParse<ExamRecordInput> {
  const subject = subjectSchema(scope).safeParse(readSubject(formData));
  const common = { examDate: formData.get("examDate"), notes: formData.get("notes") };

  const intent = formData.get("intent");

  if (intent !== "result" && intent !== "candidate") {
    const subjectErrors = subject.success ? {} : z.flattenError(subject.error).fieldErrors;
    return { success: false, fieldErrors: { ...subjectErrors, intent: ["اختر نوع الحفظ"] } };
  }

  if (intent === "result") {
    const parsed = merge(
      resultSchema.safeParse({
        ...common,
        score: formData.get("score"),
        status: formData.get("status"),
        grade: formData.get("grade"),
      }),
      subject,
    );
    return parsed.success ? { success: true, data: { ...parsed.data, intent: "result" as const } } : parsed;
  }

  const parsed = merge(candidateSchema.safeParse(common), subject);
  return parsed.success ? { success: true, data: { ...parsed.data, intent: "candidate" as const } } : parsed;
}

/** Columns written for a record form; a candidate clears any previous result. */
export function toExamRecordRow(input: ExamRecordInput) {
  const base = {
    juz_count: input.juz_count,
    tajweed_course_id: input.tajweed_course_id,
    subject: input.subject,
    exam_date: input.examDate,
    notes: input.notes,
  };
  return input.intent === "result"
    ? { ...base, status: input.status, score: input.score, grade: input.grade }
    : { ...base, status: "candidate" as const, score: null, grade: null };
}

// -----------------------------------------------------------------------------
// List filters (URL search params)
// -----------------------------------------------------------------------------

export const EXAM_LIST_STATUSES = ["candidate", "passed", "failed"] as const;

const uuidParam = z
  .string()
  .optional()
  .transform((v) => (v && z.uuid().safeParse(v).success ? v : undefined));

export const examFiltersSchema = z.object({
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
  halaqa: uuidParam,
  type: uuidParam,
  status: z
    .string()
    .optional()
    .transform((v) =>
      (EXAM_LIST_STATUSES as readonly string[]).includes(v ?? "")
        ? (v as (typeof EXAM_LIST_STATUSES)[number])
        : undefined,
    ),
});

export type ExamFilters = z.output<typeof examFiltersSchema>;

export function parseExamFilters(params: Record<string, string | string[] | undefined>): ExamFilters {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return examFiltersSchema.parse({
    q: first(params.q),
    halaqa: first(params.halaqa),
    type: first(params.type),
    status: first(params.status),
  });
}
