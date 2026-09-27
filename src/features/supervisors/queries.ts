import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

type StudyStage = Database["public"]["Enums"]["study_stage"];

export type SupervisorOverview = {
  id: string;
  national_id: string;
  full_name: string;
  phone: string | null;
  stages: StudyStage[];
  is_active: boolean;
  created_at: string;
};

export async function listSupervisors(): Promise<SupervisorOverview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("supervisor_overview").select("*").order("full_name");
  if (error) throw error;

  return data.map((row) => ({
    id: row.id ?? "",
    national_id: row.national_id ?? "",
    full_name: row.full_name ?? "",
    phone: row.phone,
    stages: row.stages ?? [],
    is_active: row.is_active ?? true,
    created_at: row.created_at ?? "",
  }));
}

/** Stages the signed-in supervisor follows (RLS: a supervisor reads only their own row). */
export async function getMyStages(userId: string): Promise<StudyStage[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("supervisors").select("stages").eq("id", userId).maybeSingle();
  if (error) throw error;
  return data?.stages ?? [];
}
