import "server-only";

import { createClient } from "@/lib/supabase/server";
import { parseChanges, pickEditable, type EditableValues, type EditChanges } from "./fields";

const PROFILE_COLUMNS =
  "id, national_id, full_name, birth_date, stage, memorized_juz, last_recitation_juz, last_achievement, guardian_name, guardian_national_id, guardian_relation, guardian_phone, halaqa:halaqat(name, whatsapp_url)";

export type EditRequestSummary = {
  id: string;
  status: "pending" | "approved" | "rejected";
  changes: EditChanges;
  rejectionReason: string | null;
  createdAt: string;
  reviewedAt: string | null;
};

export type MyStudentProfile = {
  id: string;
  nationalId: string;
  halaqaName: string | null;
  halaqaWhatsappUrl: string | null;
  memorizedJuz: number;
  lastRecitationJuz: number | null;
  lastAchievement: string | null;
  values: EditableValues;
  latestRequest: EditRequestSummary | null;
};

/** The signed-in student's record (RLS limits students to their own row). */
export async function getMyStudentProfile(profileId: string): Promise<MyStudentProfile | null> {
  const supabase = await createClient();
  const { data: student, error } = await supabase
    .from("students")
    .select(PROFILE_COLUMNS)
    .eq("profile_id", profileId)
    .maybeSingle();
  if (error) throw error;
  if (!student) return null;

  const { data: request, error: requestError } = await supabase
    .from("student_edit_requests")
    .select("id, status, changes, rejection_reason, created_at, reviewed_at")
    .eq("student_id", student.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (requestError) throw requestError;

  return {
    id: student.id,
    nationalId: student.national_id,
    halaqaName: student.halaqa?.name ?? null,
    halaqaWhatsappUrl: student.halaqa?.whatsapp_url ?? null,
    memorizedJuz: Number(student.memorized_juz),
    lastRecitationJuz: student.last_recitation_juz,
    lastAchievement: student.last_achievement,
    values: pickEditable(student),
    latestRequest: request
      ? {
          id: request.id,
          status: request.status,
          changes: parseChanges(request.changes),
          rejectionReason: request.rejection_reason,
          createdAt: request.created_at,
          reviewedAt: request.reviewed_at,
        }
      : null,
  };
}

export type PendingEdit = {
  id: string;
  createdAt: string;
  changes: EditChanges;
  student: { id: string; nationalId: string; halaqaName: string | null; values: EditableValues };
};

/** Admin: open edit requests with the student's current values for comparison. */
export async function listPendingEdits(): Promise<PendingEdit[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("student_edit_requests")
    .select(
      "id, created_at, changes, student:students(id, national_id, full_name, birth_date, stage, guardian_name, guardian_national_id, guardian_relation, guardian_phone, halaqa:halaqat(name))",
    )
    .eq("status", "pending")
    .order("created_at");
  if (error) throw error;

  return data.flatMap((row) =>
    row.student
      ? [
          {
            id: row.id,
            createdAt: row.created_at,
            changes: parseChanges(row.changes),
            student: {
              id: row.student.id,
              nationalId: row.student.national_id,
              halaqaName: row.student.halaqa?.name ?? null,
              values: pickEditable(row.student),
            },
          },
        ]
      : [],
  );
}

export async function getPendingEditCount(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("student_edit_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  if (error) throw error;
  return count ?? 0;
}
