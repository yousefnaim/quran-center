import type { Database } from "@/lib/supabase/database.types";

type AppRole = Database["public"]["Enums"]["app_role"];
type Sponsorship = Database["public"]["Enums"]["sponsorship_status"];
type RegistrationStatus = Database["public"]["Enums"]["registration_status"];

export const APP_NAME = "مركز تعليم القرآن الكريم";
export const APP_SUBTITLE = "مسجد الشيخ زايد — الكتيبة";

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: "مدير المركز",
  teacher: "محفّظ",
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

/** Suggestions for the free-text guardian relation field. */
export const GUARDIAN_RELATIONS = ["والده", "والدته", "جده", "جدته", "عمه", "عمته", "خاله", "خالته", "أخوه"] as const;

export const REGISTRATION_STATUS_LABELS: Record<RegistrationStatus, string> = {
  pending: "بانتظار الاعتماد",
  approved: "معتمد",
  rejected: "مرفوض",
};
