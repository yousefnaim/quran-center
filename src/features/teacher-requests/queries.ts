import "server-only";

import { createClient } from "@/lib/supabase/server";
import { APPROVAL_FIELDS, parsePayload, type ApprovalField, type RequestPayload, type RequestValue } from "./fields";

export type TeacherRequestItem = {
  id: string;
  kind: "create" | "update";
  createdAt: string;
  requesterName: string | null;
  payload: RequestPayload;
  /** The student being changed (updates only), with current values for comparison. */
  student: { id: string; nationalId: string; fullName: string; values: Record<ApprovalField, RequestValue> } | null;
};

const STUDENT_COLUMNS = `id, national_id, ${APPROVAL_FIELDS.join(", ")}`;

type StudentRow = { id: string; national_id: string; full_name: string } & Record<ApprovalField, RequestValue>;

function toItem(row: {
  id: string;
  kind: "create" | "update";
  created_at: string;
  payload: unknown;
  requester: { full_name: string } | null;
  student: StudentRow | null;
}): TeacherRequestItem {
  return {
    id: row.id,
    kind: row.kind,
    createdAt: row.created_at,
    requesterName: row.requester?.full_name ?? null,
    payload: parsePayload(row.payload),
    student: row.student
      ? {
          id: row.student.id,
          nationalId: row.student.national_id,
          fullName: row.student.full_name,
          values: Object.fromEntries(APPROVAL_FIELDS.map((f) => [f, row.student![f] ?? null])) as Record<
            ApprovalField,
            RequestValue
          >,
        }
      : null,
  };
}

/** Pending requests visible to the caller: all for the admin, their own for a teacher (RLS). */
export async function listPendingTeacherRequests(): Promise<TeacherRequestItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("teacher_student_requests")
    .select(
      `id, kind, created_at, payload,
       requester:profiles!teacher_student_requests_requested_by_fkey(full_name),
       student:students(${STUDENT_COLUMNS})`,
    )
    .eq("status", "pending")
    .order("created_at");
  if (error) throw error;
  return (data as unknown as Parameters<typeof toItem>[0][]).map(toItem);
}

export async function getPendingTeacherRequestCount(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("teacher_student_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  if (error) throw error;
  return count ?? 0;
}
