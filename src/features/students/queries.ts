import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import type { StudentFilters } from "./schemas";

export type StudentListItem = Tables<"students"> & {
  halaqa: { id: string; name: string } | null;
};

/** Students visible to the current user (RLS scopes teachers to their halaqat). */
export async function listStudents(filters: Partial<StudentFilters> = {}): Promise<StudentListItem[]> {
  const supabase = await createClient();
  let query = supabase
    .from("students")
    .select("*, halaqa:halaqat(id, name)")
    .order("full_name", { ascending: true })
    .limit(5000);

  if (filters.halaqa === "none") query = query.is("halaqa_id", null);
  else if (filters.halaqa) query = query.eq("halaqa_id", filters.halaqa);
  if (filters.sponsorship) query = query.eq("sponsorship", filters.sponsorship);
  if (filters.stage) query = query.eq("stage", filters.stage);
  if (filters.q) query = query.or(`full_name.ilike.%${filters.q}%,national_id.like.%${filters.q}%`);

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function getOwnStudentRecord(profileId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("students")
    .select("id, full_name, memorized_juz, halaqa:halaqat(name)")
    .eq("profile_id", profileId)
    .maybeSingle();
  if (error) throw error;
  return data;
}
