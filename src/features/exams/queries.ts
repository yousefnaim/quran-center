import "server-only";

import { listStudents } from "@/features/students/queries";
import { createClient } from "@/lib/supabase/server";
import type { ExamFilters } from "./schemas";
import type {
  CourseOption,
  ExamRecord,
  ExamStatCounts,
  ExamStatus,
  ExamTypeItem,
  NomineeOption,
  OpenExamRecord,
} from "./types";

const RECENT_REJECTION_MS = 14 * 24 * 60 * 60 * 1000;

const RECORD_COLUMNS = `id, status, score, grade, exam_date, notes, rejection_reason, created_at, updated_at,
  reviewed_at, juz_count, tajweed_course_id, subject,
  exam_types!inner(id, name, scope, pass_mark),
  students!inner(id, full_name, national_id, halaqa_id, halaqat(id, name)),
  requester:profiles!student_exams_requested_by_fkey(full_name)`;

type RecordRow = Omit<ExamRecord, "score" | "type" | "student" | "courseName" | "requesterName"> & {
  score: number | string | null;
  exam_types: ExamRecord["type"];
  students: { id: string; full_name: string; national_id: string; halaqat: { id: string; name: string } | null };
  requester: { full_name: string } | null;
};

function toRecord(row: RecordRow, courseNames: Map<string, string>): ExamRecord {
  const { exam_types, students, requester, ...rest } = row;
  return {
    ...rest,
    score: rest.score === null ? null : Number(rest.score),
    type: exam_types,
    student: {
      id: students.id,
      full_name: students.full_name,
      national_id: students.national_id,
      halaqa: students.halaqat,
    },
    courseName: rest.tajweed_course_id ? (courseNames.get(rest.tajweed_course_id) ?? null) : null,
    requesterName: requester?.full_name ?? null,
  };
}

/** Course id → name for exam subjects (staff: every course; a student: their exams' courses). */
export async function listExamCourseOptions(): Promise<CourseOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("exam_tajweed_courses");
  if (error) throw error;
  return data;
}

/** Records visible to the caller (RLS), newest change first. */
export async function listExamRecords(
  filters: Partial<ExamFilters> = {},
  statuses: ExamStatus[] = ["candidate", "passed", "failed"],
  options: { requestedBy?: string } = {},
): Promise<ExamRecord[]> {
  const supabase = await createClient();
  let query = supabase
    .from("student_exams")
    .select(RECORD_COLUMNS)
    .in("status", statuses)
    .order("updated_at", { ascending: false })
    .limit(5000);

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.type) query = query.eq("exam_type_id", filters.type);
  if (filters.halaqa) query = query.eq("students.halaqa_id", filters.halaqa);
  if (filters.q) {
    query = query.or(`full_name.ilike.%${filters.q}%,national_id.like.%${filters.q}%`, { referencedTable: "students" });
  }
  if (options.requestedBy) query = query.eq("requested_by", options.requestedBy);

  const [{ data, error }, courses] = await Promise.all([query, listExamCourseOptions()]);
  if (error) throw error;
  const names = new Map(courses.map((c) => [c.id, c.name]));
  return (data as unknown as RecordRow[]).map((row) => toRecord(row, names));
}

export async function listPendingExamRequests(): Promise<ExamRecord[]> {
  const records = await listExamRecords({}, ["requested"]);
  return records.reverse(); // oldest request first
}

/** A teacher's pending requests plus the ones rejected in the last two weeks. */
export async function listMyExamRequests(teacherId: string): Promise<ExamRecord[]> {
  const since = new Date(Date.now() - RECENT_REJECTION_MS).toISOString();
  const records = await listExamRecords({}, ["requested", "rejected"], { requestedBy: teacherId });
  return records.filter((r) => r.status === "requested" || (r.reviewed_at !== null && r.reviewed_at >= since));
}

/** The signed-in student's nominations and results (RLS hides requests and rejections). */
export async function listMyExams(): Promise<ExamRecord[]> {
  return listExamRecords();
}

export async function listExamTypes(): Promise<ExamTypeItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("exam_types")
    .select("id, name, scope, pass_mark, description, is_active, student_exams(count)")
    .order("name");
  if (error) throw error;
  return (data as unknown as (Omit<ExamTypeItem, "record_count"> & { student_exams: { count: number }[] })[]).map(
    ({ student_exams, ...type }) => ({ ...type, record_count: student_exams[0]?.count ?? 0 }),
  );
}

/** Students the caller may nominate (RLS: all for the admin, their halaqat for a teacher). */
export async function listNomineeOptions(): Promise<NomineeOption[]> {
  const students = await listStudents();
  return students.map((s) => ({
    id: s.id,
    full_name: s.full_name,
    national_id: s.national_id,
    halaqaName: s.halaqa?.name ?? null,
  }));
}

export async function listOpenExamRecords(): Promise<OpenExamRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("student_exams")
    .select("student_id, exam_type_id, juz_count, tajweed_course_id, subject, status")
    .in("status", ["requested", "candidate"]);
  if (error) throw error;
  return data as OpenExamRecord[];
}

export async function getExamStats(
  year: number,
  { withPending = false }: { withPending?: boolean } = {},
): Promise<ExamStatCounts> {
  const supabase = await createClient();
  const head = { count: "exact", head: true } as const;
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const [candidates, passed, failed, pending] = await Promise.all([
    supabase.from("student_exams").select("id", head).eq("status", "candidate"),
    supabase
      .from("student_exams")
      .select("id", head)
      .eq("status", "passed")
      .gte("exam_date", from)
      .lte("exam_date", to),
    supabase
      .from("student_exams")
      .select("id", head)
      .eq("status", "failed")
      .gte("exam_date", from)
      .lte("exam_date", to),
    withPending ? supabase.from("student_exams").select("id", head).eq("status", "requested") : null,
  ]);
  for (const result of [candidates, passed, failed, pending]) {
    if (result?.error) throw result.error;
  }
  return {
    candidates: candidates.count ?? 0,
    passedThisYear: passed.count ?? 0,
    failedThisYear: failed.count ?? 0,
    pending: pending ? (pending.count ?? 0) : null,
  };
}

export async function getPendingExamRequestCount(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("student_exams")
    .select("id", { count: "exact", head: true })
    .eq("status", "requested");
  if (error) throw error;
  return count ?? 0;
}
