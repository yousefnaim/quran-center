import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { serverEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";
import { deriveStudentPassword, studentEmail } from "./credentials";

type AdminClient = SupabaseClient<Database>;

type StudentIdentity = {
  id: string;
  national_id: string;
  full_name: string;
  profile_id: string | null;
};

/**
 * Students get an auth account lazily on their first login, so importing or
 * adding hundreds of students never creates unused auth users.
 * Returns the credentials to sign in with.
 */
export async function ensureStudentAccount(admin: AdminClient, student: StudentIdentity) {
  const email = studentEmail(student.national_id);
  const password = deriveStudentPassword(student.national_id, serverEnv().AUTH_SECRET);

  if (student.profile_id) return { email, password };

  const { data: existing } = await admin
    .from("profiles")
    .select("id")
    .eq("role", "student")
    .eq("national_id", student.national_id)
    .maybeSingle();

  let userId = existing?.id;

  if (!userId) {
    const { data: created, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { role: "student" },
      user_metadata: { full_name: student.full_name },
    });
    if (error || !created.user) throw error ?? new Error("Failed to create student account");
    userId = created.user.id;

    const { error: profileError } = await admin.from("profiles").insert({
      id: userId,
      role: "student",
      national_id: student.national_id,
      full_name: student.full_name,
    });
    if (profileError) {
      await admin.auth.admin.deleteUser(userId);
      throw profileError;
    }
  } else {
    // Re-align the password in case AUTH_SECRET was rotated.
    await admin.auth.admin.updateUserById(userId, { password });
  }

  const { error: linkError } = await admin.from("students").update({ profile_id: userId }).eq("id", student.id);
  if (linkError) throw linkError;

  return { email, password };
}

/** Removes a student's auth account (e.g. on delete or national ID change). */
export async function removeStudentAccount(admin: AdminClient, profileId: string | null) {
  if (!profileId) return;
  const { error } = await admin.auth.admin.deleteUser(profileId);
  if (error && error.status !== 404) throw error;
}
