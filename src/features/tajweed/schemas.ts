import { z } from "zod";

import { optionalText } from "@/lib/form-fields";
import { ATTENDANCE_VALUES, TAJWEED_LEVEL_VALUES } from "@/lib/labels";

const requiredText = (label: string) =>
  z
    .string({ error: `${label} مطلوب` })
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(1, `${label} مطلوب`).min(2, `${label} قصير جداً`).max(120, `${label} طويل جداً`));

const timeSchema = (label: string) =>
  z
    .string({ error: `${label} مطلوب` })
    .min(1, `${label} مطلوب`)
    .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, `${label} غير صالح`)
    .transform((v) => v.slice(0, 5));

const dateSchema = (label: string) =>
  z
    .string({ error: `${label} مطلوب` })
    .min(1, `${label} مطلوب`)
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} غير صالح`)
    .refine((v) => !Number.isNaN(Date.parse(v)), `${label} غير صالح`);

const daysSchema = z
  .array(z.coerce.number().int().min(0).max(6))
  .min(1, "اختر يوماً واحداً على الأقل")
  .transform((days) => [...new Set(days)].sort((a, b) => a - b));

/** Schedule fields a teacher may ask to change; the admin edits them directly too. */
const scheduleShape = {
  location: requiredText("المكان"),
  days: daysSchema,
  startTime: timeSchema("وقت البداية"),
  endTime: timeSchema("وقت النهاية"),
  startDate: dateSchema("تاريخ البداية"),
  endDate: dateSchema("تاريخ النهاية"),
  notes: optionalText(500, "الملاحظات طويلة جداً"),
};

type ScheduleValues = { startTime: string; endTime: string; startDate: string; endDate: string };

function checkSchedule(value: ScheduleValues, ctx: z.RefinementCtx) {
  if (value.endTime <= value.startTime) {
    ctx.addIssue({ code: "custom", path: ["endTime"], message: "وقت النهاية يجب أن يكون بعد وقت البداية" });
  }
  if (value.endDate < value.startDate) {
    ctx.addIssue({ code: "custom", path: ["endDate"], message: "تاريخ النهاية يجب ألا يسبق تاريخ البداية" });
  }
}

export const courseFormSchema = z
  .object({
    name: requiredText("اسم الدورة"),
    level: z.enum(TAJWEED_LEVEL_VALUES, { error: "اختر مستوى الدورة" }),
    ...scheduleShape,
    teacherIds: z.array(z.uuid()).max(20, "عدد المحفّظين كبير"),
  })
  .superRefine(checkSchedule);

export type CourseInput = z.output<typeof courseFormSchema>;

function readSchedule(formData: FormData) {
  return {
    location: formData.get("location"),
    days: formData.getAll("days").filter((v) => v !== ""),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    notes: formData.get("notes"),
  };
}

export function parseCourseForm(formData: FormData) {
  return courseFormSchema.safeParse({
    name: formData.get("name"),
    level: formData.get("level"),
    ...readSchedule(formData),
    teacherIds: formData.getAll("teacherIds").filter((v) => v !== ""),
  });
}

export const reasonSchema = optionalText(300, "السبب طويل جداً");

export const courseUpdateRequestSchema = z
  .object({ ...scheduleShape, reason: reasonSchema })
  .superRefine(checkSchedule);

export function parseCourseUpdateRequest(formData: FormData) {
  return courseUpdateRequestSchema.safeParse({ ...readSchedule(formData), reason: formData.get("reason") });
}

/** Course columns a teacher's request may change (the DB CHECK allows the same keys). */
export const REQUESTABLE_COURSE_FIELDS = [
  "location",
  "days",
  "start_time",
  "end_time",
  "start_date",
  "end_date",
  "notes",
] as const;

export type RequestableCourseField = (typeof REQUESTABLE_COURSE_FIELDS)[number];
export type CourseChanges = Partial<Record<RequestableCourseField, string | number[] | null>>;

type CourseSchedule = {
  location: string;
  days: number[];
  start_time: string;
  end_time: string;
  start_date: string;
  end_date: string;
  notes: string | null;
};

/** Only the values that differ from the course today, keyed by column. */
export function courseChanges(current: CourseSchedule, input: z.output<typeof courseUpdateRequestSchema>) {
  const proposed: Required<CourseChanges> = {
    location: input.location,
    days: input.days,
    start_time: input.startTime,
    end_time: input.endTime,
    start_date: input.startDate,
    end_date: input.endDate,
    notes: input.notes,
  };
  const normalized: Required<CourseChanges> = {
    ...current,
    days: [...current.days].sort((a, b) => a - b),
    start_time: current.start_time.slice(0, 5),
    end_time: current.end_time.slice(0, 5),
  };

  const changes: CourseChanges = {};
  for (const field of REQUESTABLE_COURSE_FIELDS) {
    if (JSON.stringify(proposed[field]) !== JSON.stringify(normalized[field])) {
      (changes as Record<string, unknown>)[field] = proposed[field];
    }
  }
  return changes;
}

export const removalRequestSchema = z.object({ studentId: z.uuid(), reason: reasonSchema });

export const enrollmentSchema = z.object({
  studentIds: z.array(z.uuid()).min(1, "اختر طالباً واحداً على الأقل").max(500, "عدد كبير من الطلاب"),
});

export const attendanceSchema = z.object({
  sessionDate: dateSchema("تاريخ الجلسة"),
  entries: z
    .array(z.object({ student_id: z.uuid(), status: z.enum(ATTENDANCE_VALUES) }))
    .min(1, "سجّل حضور طالب واحد على الأقل"),
});

/** Attendance posts one `status:<studentId>` field per marked student. */
export function parseAttendanceForm(formData: FormData) {
  const entries: { student_id: string; status: FormDataEntryValue }[] = [];
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("status:") && value !== "") entries.push({ student_id: key.slice(7), status: value });
  }
  return attendanceSchema.safeParse({ sessionDate: formData.get("sessionDate"), entries });
}
