import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import { ROLE_HOME, type AppRole } from "./routes";

export type SessionUser = {
  id: string;
  role: AppRole;
  fullName: string;
  nationalId: string;
};

/**
 * The signed-in user with their authoritative role from `profiles`.
 * Memoized per request so layouts and pages share one lookup.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, full_name, national_id, teacher:teachers(is_active), supervisor:supervisors(is_active)")
    .eq("id", userId)
    .maybeSingle();

  if (!profile) return null;
  if (profile.role === "teacher" && profile.teacher?.is_active === false) return null;
  if (profile.role === "supervisor" && profile.supervisor?.is_active !== true) return null;

  return {
    id: profile.id,
    role: profile.role,
    fullName: profile.full_name,
    nationalId: profile.national_id,
  };
});

/** For pages and layouts: redirects away unless the user holds one of `roles`. */
export async function requireRole(...roles: AppRole[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  // No usable profile: clear any stale session first so the proxy does not bounce back here.
  if (!user) redirect("/auth/signout");
  if (!roles.includes(user.role)) redirect(ROLE_HOME[user.role]);
  return user;
}

/** For Server Actions and Route Handlers: returns null instead of redirecting. */
export async function authorize(...roles: AppRole[]): Promise<SessionUser | null> {
  const user = await getCurrentUser();
  return user && roles.includes(user.role) ? user : null;
}
