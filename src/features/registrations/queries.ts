import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export type RegistrationRequest = Tables<"registration_requests">;

/** Admin view: pending requests first, then the most recent decisions. */
export async function listRegistrationRequests() {
  const supabase = await createClient();
  const [pending, reviewed] = await Promise.all([
    supabase.from("registration_requests").select("*").eq("status", "pending").order("created_at"),
    supabase
      .from("registration_requests")
      .select("*")
      .neq("status", "pending")
      .order("reviewed_at", { ascending: false })
      .limit(20),
  ]);
  if (pending.error) throw pending.error;
  if (reviewed.error) throw reviewed.error;
  return { pending: pending.data, reviewed: reviewed.data };
}

/**
 * Latest request for an unauthenticated applicant. Uses the service role
 * because the applicant has no session; callers must pass a national ID
 * obtained from the signed registration cookie.
 */
export async function getLatestRegistration(nationalId: string): Promise<RegistrationRequest | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("registration_requests")
    .select("*")
    .eq("national_id", nationalId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}
