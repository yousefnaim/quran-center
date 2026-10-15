import type { Database } from "@/lib/supabase/database.types";

type Enums = Database["public"]["Enums"];

export type ExamScope = Enums["exam_scope"];
export type ExamStatus = Enums["exam_status"];
export type ExamGrade = Enums["exam_grade"];

/** What a record examines: exactly one is set, matching the type's scope. */
export type ExamSubjectColumns = {
  juz_count: number | null;
  tajweed_course_id: string | null;
  subject: string | null;
};

export type ExamTypeItem = {
  id: string;
  name: string;
  scope: ExamScope;
  pass_mark: number;
  description: string | null;
  is_active: boolean;
  /** Records visible to the caller (all of them for the admin). */
  record_count: number;
};

export type ExamRecord = ExamSubjectColumns & {
  id: string;
  status: ExamStatus;
  score: number | null;
  grade: ExamGrade | null;
  exam_date: string | null;
  notes: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  reviewed_at: string | null;
  /** Name of `tajweed_course_id`, resolved through `exam_tajweed_courses()`. */
  courseName: string | null;
  type: { id: string; name: string; scope: ExamScope; pass_mark: number };
  student: { id: string; full_name: string; national_id: string; halaqa: { id: string; name: string } | null };
  requesterName: string | null;
};

export type CourseOption = { id: string; name: string };

export type NomineeOption = { id: string; full_name: string; national_id: string; halaqaName: string | null };

/** An open record, used to disable duplicate nominations in the dialog. */
export type OpenExamRecord = ExamSubjectColumns & {
  student_id: string;
  exam_type_id: string;
  status: "requested" | "candidate";
};

export type ExamStatCounts = {
  candidates: number;
  passedThisYear: number;
  failedThisYear: number;
  /** Pending teacher requests; null when the caller does not review them. */
  pending: number | null;
};
