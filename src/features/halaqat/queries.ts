import "server-only";

import { createClient } from "@/lib/supabase/server";

export type HalaqaTeacherRef = { id: string; full_name: string };

export type HalaqaOverview = {
  id: string;
  name: string;
  notes: string | null;
  created_at: string;
  student_count: number;
  teachers: HalaqaTeacherRef[];
  whatsapp_url: string | null;
};

function toOverview(row: {
  id: string | null;
  name: string | null;
  notes: string | null;
  created_at: string | null;
  student_count: number | null;
  teachers: unknown;
  whatsapp_url: string | null;
}): HalaqaOverview {
  return {
    id: row.id ?? "",
    name: row.name ?? "",
    notes: row.notes,
    created_at: row.created_at ?? "",
    student_count: row.student_count ?? 0,
    teachers: Array.isArray(row.teachers) ? (row.teachers as HalaqaTeacherRef[]) : [],
    whatsapp_url: row.whatsapp_url,
  };
}

/** Halaqat visible to the current user, with student counts and teachers. */
export async function listHalaqat(options: { orderBy?: "name" | "students" } = {}): Promise<HalaqaOverview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("halaqa_overview")
    .select("*")
    .order(options.orderBy === "students" ? "student_count" : "name", {
      ascending: options.orderBy !== "students",
    });
  if (error) throw error;
  return data.map(toOverview);
}

export async function getHalaqa(id: string): Promise<HalaqaOverview | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("halaqa_overview").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toOverview(data) : null;
}

/** Lightweight list for <select> inputs. */
export async function listHalaqaOptions(): Promise<{ id: string; name: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("halaqat").select("id, name").order("name");
  if (error) throw error;
  return data;
}
