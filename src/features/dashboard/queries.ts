import "server-only";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const statsSchema = z.object({
  students: z.number(),
  teachers: z.number(),
  halaqat: z.number(),
  sponsored: z.number(),
  candidates: z.number(),
  unassigned: z.number(),
  tajweed_courses: z.number(),
  pending_registrations: z.number(),
  pending_edits: z.number(),
});

export type DashboardStats = z.infer<typeof statsSchema>;

export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_dashboard_stats");
  if (error) throw error;
  return statsSchema.parse(data);
}

export async function getPendingRegistrationCount(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("registration_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  if (error) throw error;
  return count ?? 0;
}
