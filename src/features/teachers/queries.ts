import "server-only";

import { createClient } from "@/lib/supabase/server";

export type TeacherOverview = {
  id: string;
  national_id: string;
  full_name: string;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  student_count: number;
  halaqat: { id: string; name: string }[];
};

export async function listTeachers(): Promise<TeacherOverview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("teacher_overview").select("*").order("full_name");
  if (error) throw error;

  return data.map((row) => ({
    id: row.id ?? "",
    national_id: row.national_id ?? "",
    full_name: row.full_name ?? "",
    phone: row.phone,
    is_active: row.is_active ?? true,
    created_at: row.created_at ?? "",
    student_count: row.student_count ?? 0,
    halaqat: Array.isArray(row.halaqat) ? (row.halaqat as TeacherOverview["halaqat"]) : [],
  }));
}

/** Active teachers, for assigning to a halaqa. */
export async function listTeacherOptions(): Promise<{ id: string; full_name: string }[]> {
  const teachers = await listTeachers();
  return teachers.filter((t) => t.is_active).map(({ id, full_name }) => ({ id, full_name }));
}
