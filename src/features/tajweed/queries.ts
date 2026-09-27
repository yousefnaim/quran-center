import "server-only";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { courseStatus, pastSessionDates } from "./schedule";
import { REQUESTABLE_COURSE_FIELDS, type CourseChanges } from "./schemas";

type Enums = Database["public"]["Enums"];

export type CourseTeacherRef = { id: string; full_name: string };

export type TajweedCourse = {
  id: string;
  name: string;
  level: Enums["tajweed_level"];
  location: string;
  days: number[];
  start_time: string;
  end_time: string;
  start_date: string;
  end_date: string;
  notes: string | null;
  created_at: string;
  /** Enrolled students visible to the caller (a supervisor counts their stages only). */
  student_count: number;
  teachers: CourseTeacherRef[];
  status: ReturnType<typeof courseStatus>;
};

type OverviewRow = Database["public"]["Views"]["tajweed_course_overview"]["Row"];

function toCourse(row: OverviewRow): TajweedCourse {
  const course = {
    id: row.id ?? "",
    name: row.name ?? "",
    level: row.level ?? "beginner",
    location: row.location ?? "",
    days: row.days ?? [],
    start_time: row.start_time ?? "00:00:00",
    end_time: row.end_time ?? "00:00:00",
    start_date: row.start_date ?? "",
    end_date: row.end_date ?? "",
    notes: row.notes,
    created_at: row.created_at ?? "",
    student_count: row.student_count ?? 0,
    teachers: Array.isArray(row.teachers) ? (row.teachers as CourseTeacherRef[]) : [],
  };
  return { ...course, status: courseStatus(course) };
}

const STATUS_ORDER = { active: 0, upcoming: 1, finished: 2 } as const;

/** Courses visible to the caller (RLS): all for the admin, assigned ones for a teacher. */
export async function listCourses(): Promise<TajweedCourse[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tajweed_course_overview")
    .select("*")
    .order("start_date", { ascending: false });
  if (error) throw error;
  return data.map(toCourse).sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
}

export async function getCourse(id: string): Promise<TajweedCourse | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("tajweed_course_overview").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toCourse(data) : null;
}

export type RosterStudent = {
  student_id: string;
  full_name: string;
  national_id: string;
  stage: Enums["study_stage"] | null;
  halaqa_name: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  enrolled_at: string;
  present: number;
  absent: number;
  excused: number;
};

/** Enrolled students with attendance totals, scoped by the roster RPC. */
export async function getCourseRoster(courseId: string): Promise<RosterStudent[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tajweed_course_roster", { p_course_id: courseId });
  if (error) throw error;
  return data;
}

/** Marks recorded for one session: student id → status. */
export async function getSessionAttendance(
  courseId: string,
  sessionDate: string,
): Promise<Record<string, Enums["attendance_status"]>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tajweed_attendance")
    .select("student_id, status")
    .eq("course_id", courseId)
    .eq("session_date", sessionDate);
  if (error) throw error;
  return Object.fromEntries(data.map((row) => [row.student_id, row.status]));
}

/** Session dates that already have attendance, newest first. */
export async function listRecordedSessions(courseId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tajweed_attendance")
    .select("session_date")
    .eq("course_id", courseId)
    .order("session_date", { ascending: false })
    .limit(2000);
  if (error) throw error;
  return [...new Set(data.map((row) => row.session_date))];
}

/** Everything the attendance sheet needs; `requested` is the `?session=` date, if any. */
export async function getAttendanceSheetData(course: TajweedCourse, requested?: string) {
  const sessions = pastSessionDates(course);
  const sessionDate = requested && sessions.includes(requested) ? requested : (sessions[0] ?? null);
  const [marks, recorded] = await Promise.all([
    sessionDate ? getSessionAttendance(course.id, sessionDate) : Promise.resolve({}),
    listRecordedSessions(course.id),
  ]);
  return { sessions, sessionDate, marks, recorded };
}

/** Students not yet in the course, for the admin's enroll picker. */
export async function listEnrollableStudents(courseId: string) {
  const supabase = await createClient();
  const [{ data: students, error }, { data: enrolled, error: enrolledError }] = await Promise.all([
    supabase
      .from("students")
      .select("id, full_name, national_id, stage, halaqa:halaqat(name)")
      .order("full_name")
      .limit(5000),
    supabase.from("tajweed_enrollments").select("student_id").eq("course_id", courseId),
  ]);
  if (error) throw error;
  if (enrolledError) throw enrolledError;

  const taken = new Set(enrolled.map((e) => e.student_id));
  return students
    .filter((s) => !taken.has(s.id))
    .map((s) => ({
      id: s.id,
      full_name: s.full_name,
      national_id: s.national_id,
      stage: s.stage,
      halaqaName: s.halaqa?.name ?? null,
    }));
}

export type EnrollableStudent = Awaited<ReturnType<typeof listEnrollableStudents>>[number];

// -----------------------------------------------------------------------------
// Requests
// -----------------------------------------------------------------------------

const payloadSchema = z
  .object({
    location: z.string(),
    days: z.array(z.number()),
    start_time: z.string(),
    end_time: z.string(),
    start_date: z.string(),
    end_date: z.string(),
    notes: z.string().nullable(),
  })
  .partial();

export type TajweedRequestItem = {
  id: string;
  kind: Enums["tajweed_request_kind"];
  createdAt: string;
  reason: string | null;
  requesterName: string | null;
  changes: CourseChanges;
  course: Pick<
    TajweedCourse,
    "id" | "name" | "location" | "days" | "start_time" | "end_time" | "start_date" | "end_date" | "notes"
  >;
  student: { id: string; fullName: string; nationalId: string } | null;
};

/** Pending course requests: all for the admin, their own for a teacher (RLS). */
export async function listPendingTajweedRequests(courseId?: string): Promise<TajweedRequestItem[]> {
  const supabase = await createClient();
  let query = supabase
    .from("tajweed_course_requests")
    .select(
      `id, kind, created_at, payload, reason, student_id,
       requester:profiles!tajweed_course_requests_requested_by_fkey(full_name),
       course:tajweed_courses(id, name, location, days, start_time, end_time, start_date, end_date, notes)`,
    )
    .eq("status", "pending")
    .order("created_at");
  if (courseId) query = query.eq("course_id", courseId);
  const { data, error } = await query;
  if (error) throw error;

  // Teachers cannot read students outside their halaqat: names come from the course roster.
  const rosters = new Map<string, Map<string, RosterStudent>>();
  for (const courseIdOfRow of new Set(data.filter((r) => r.student_id).map((r) => r.course?.id ?? ""))) {
    if (!courseIdOfRow) continue;
    const roster = await getCourseRoster(courseIdOfRow);
    rosters.set(courseIdOfRow, new Map(roster.map((s) => [s.student_id, s])));
  }

  return data.flatMap((row) => {
    if (!row.course) return [];
    const parsed = payloadSchema.safeParse(row.payload);
    const changes = parsed.success
      ? Object.fromEntries(REQUESTABLE_COURSE_FIELDS.filter((f) => f in parsed.data).map((f) => [f, parsed.data[f]]))
      : {};
    const student = row.student_id ? rosters.get(row.course.id)?.get(row.student_id) : undefined;
    return [
      {
        id: row.id,
        kind: row.kind,
        createdAt: row.created_at,
        reason: row.reason,
        requesterName: row.requester?.full_name ?? null,
        changes: changes as CourseChanges,
        course: row.course,
        student: row.student_id
          ? {
              id: row.student_id,
              fullName: student?.full_name ?? "طالب لم يعد في الدورة",
              nationalId: student?.national_id ?? "",
            }
          : null,
      },
    ];
  });
}

export async function getPendingTajweedRequestCount(courseId?: string): Promise<number> {
  const supabase = await createClient();
  let query = supabase
    .from("tajweed_course_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  if (courseId) query = query.eq("course_id", courseId);
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

// -----------------------------------------------------------------------------
// Student view
// -----------------------------------------------------------------------------

const myCourseSchema = z.object({
  id: z.string(),
  name: z.string(),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  location: z.string(),
  days: z.array(z.number()),
  start_time: z.string(),
  end_time: z.string(),
  start_date: z.string(),
  end_date: z.string(),
  notes: z.string().nullable(),
  teachers: z.array(z.string()),
  present: z.number(),
  absent: z.number(),
  excused: z.number(),
});

export type MyTajweedCourse = z.infer<typeof myCourseSchema> & { status: TajweedCourse["status"] };

/** The signed-in student's courses (security definer RPC scoped to auth.uid()). */
export async function getMyTajweedCourses(): Promise<MyTajweedCourse[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_tajweed_courses");
  if (error) throw error;
  return z
    .array(myCourseSchema)
    .parse(data)
    .map((course) => ({ ...course, status: courseStatus(course) }));
}
