import type { Database } from "@/lib/supabase/database.types";

type AppRole = Database["public"]["Enums"]["app_role"];
type Sponsorship = Database["public"]["Enums"]["sponsorship_status"];
type RegistrationStatus = Database["public"]["Enums"]["registration_status"];

export const APP_NAME = "مركز تعليم القرآن الكريم";
export const APP_SUBTITLE = "مسجد الشيخ زايد — الكتيبة";

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: "مدير المركز",
  teacher: "محفّظ",
  supervisor: "مشرف",
  student: "طالب",
};

export const SPONSORSHIP_LABELS: Record<Sponsorship, string> = {
  none: "بدون",
  candidate: "مرشّح",
  sponsored: "مكفول",
};

export const SPONSORSHIP_VALUES = ["none", "candidate", "sponsored"] as const satisfies readonly Sponsorship[];

type StudyStage = Database["public"]["Enums"]["study_stage"];

export const STAGE_LABELS: Record<StudyStage, string> = {
  primary: "الإبتدائي",
  preparatory: "الإعدادي",
  secondary: "الثانوية",
  dropped_out: "منقطع",
};

export const STAGE_VALUES = [
  "primary",
  "preparatory",
  "secondary",
  "dropped_out",
] as const satisfies readonly StudyStage[];

/** Stages a supervisor can follow (drop-outs belong to no stage). */
export const SUPERVISED_STAGE_VALUES = ["primary", "preparatory", "secondary"] as const satisfies readonly StudyStage[];

/** Suggestions for the free-text guardian relation field. */
export const GUARDIAN_RELATIONS = ["والده", "والدته", "جده", "جدته", "عمه", "عمته", "خاله", "خالته", "أخوه"] as const;

export const REGISTRATION_STATUS_LABELS: Record<RegistrationStatus, string> = {
  pending: "بانتظار الاعتماد",
  approved: "معتمد",
  rejected: "مرفوض",
};

type TajweedLevel = Database["public"]["Enums"]["tajweed_level"];
type AttendanceStatus = Database["public"]["Enums"]["attendance_status"];

export const TAJWEED_LEVEL_LABELS: Record<TajweedLevel, string> = {
  beginner: "تمهيدي",
  intermediate: "متوسط",
  advanced: "متقدم",
};

export const TAJWEED_LEVEL_VALUES = ["beginner", "intermediate", "advanced"] as const satisfies readonly TajweedLevel[];

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  present: "حاضر",
  absent: "غائب",
  excused: "بعذر",
};

export const ATTENDANCE_VALUES = ["present", "absent", "excused"] as const satisfies readonly AttendanceStatus[];

export const CENTER_ATTENDANCE_VALUES = ["present", "absent", "late", "excused"] as const;
export const CENTER_ATTENDANCE_LABELS: Record<(typeof CENTER_ATTENDANCE_VALUES)[number], string> = {
  present: "حاضر",
  absent: "غائب",
  late: "متأخر",
  excused: "معتذر",
};

/** Index = JS getDay() / Postgres dow (0 = Sunday). */
export const WEEKDAY_LABELS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"] as const;

/** Display order of weekdays for the center (the week starts on Saturday). */
export const WEEKDAY_ORDER = [6, 0, 1, 2, 3, 4, 5] as const;

export type TajweedCourseStatus = "upcoming" | "active" | "finished";

export const TAJWEED_STATUS_LABELS: Record<TajweedCourseStatus, string> = {
  upcoming: "قادمة",
  active: "جارية",
  finished: "منتهية",
};

type ExamScope = Database["public"]["Enums"]["exam_scope"];
type ExamStatus = Database["public"]["Enums"]["exam_status"];
type ExamGrade = Database["public"]["Enums"]["exam_grade"];

export const EXAM_SCOPE_VALUES = ["juz", "tajweed", "general"] as const satisfies readonly ExamScope[];

export const EXAM_SCOPE_LABELS: Record<ExamScope, string> = {
  juz: "أجزاء",
  tajweed: "أحكام",
  general: "عام",
};

export const EXAM_STATUS_LABELS: Record<ExamStatus, string> = {
  requested: "بانتظار الاعتماد",
  candidate: "مرشّح",
  passed: "ناجح",
  failed: "راسب",
  rejected: "مرفوض",
};

export const EXAM_GRADE_VALUES = [
  "excellent",
  "very_good",
  "good",
  "acceptable",
] as const satisfies readonly ExamGrade[];

export const EXAM_GRADE_LABELS: Record<ExamGrade, string> = {
  excellent: "ممتاز",
  very_good: "جيد جداً",
  good: "جيد",
  acceptable: "مقبول",
};
