"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { actionError, INVALID_INPUT, UNEXPECTED_ERROR, type ActionResult } from "@/lib/action-result";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { setRegistrationCookie } from "@/features/registrations/registration-cookie";
import { passwordCandidates, staffEmail } from "./credentials";
import { ROLE_HOME } from "./routes";
import { changePasswordSchema, staffLoginSchema, studentLoginSchema } from "./schemas";
import { authorize } from "./session";
import { ensureStudentAccount } from "./student-account";

const INVALID_CREDENTIALS = "رقم الهوية أو كلمة المرور غير صحيحة";
const USE_STUDENT_TAB = "هذا رقم هوية طالب، ادخل من تبويب «طالب» برقم الهوية فقط";
const USE_STAFF_TAB = "هذا رقم هوية لحساب محفّظ أو مشرف أو إدارة، ادخل من تبويب «محفّظ / إدارة» بكلمة المرور";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/** Tries the canonical password, then the raw input (passwords stored before normalization). */
async function signInStaff(supabase: ServerClient, nationalId: string, rawPassword: string) {
  for (const password of passwordCandidates(rawPassword)) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: staffEmail(nationalId), password });
    if (!error && data.user) return data.user;
  }
  return null;
}

/** Which kinds of account a national ID has, to point users to the right login tab. */
async function accountKinds(nationalId: string) {
  const admin = createAdminClient();
  const [staff, student] = await Promise.all([
    admin
      .from("profiles")
      .select("id")
      .eq("national_id", nationalId)
      .in("role", ["admin", "teacher", "supervisor"])
      .maybeSingle(),
    admin.from("students").select("id").eq("national_id", nationalId).maybeSingle(),
  ]);
  return { isStaff: Boolean(staff.data), isStudent: Boolean(student.data) };
}

export async function loginStaffAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = staffLoginSchema.safeParse({
    nationalId: formData.get("nationalId"),
    password: formData.get("password"),
  });
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  const supabase = await createClient();
  const user = await signInStaff(supabase, parsed.data.nationalId, parsed.data.password);
  if (!user) {
    const { isStaff, isStudent } = await accountKinds(parsed.data.nationalId);
    return actionError(!isStaff && isStudent ? USE_STUDENT_TAB : INVALID_CREDENTIALS);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, teacher:teachers(is_active), supervisor:supervisors(is_active)")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role === "student") {
    await supabase.auth.signOut();
    return actionError(INVALID_CREDENTIALS);
  }
  if (
    (profile.role === "teacher" && profile.teacher?.is_active === false) ||
    (profile.role === "supervisor" && profile.supervisor?.is_active !== true)
  ) {
    await supabase.auth.signOut();
    return actionError("هذا الحساب موقوف، يرجى مراجعة إدارة المركز");
  }

  redirect(ROLE_HOME[profile.role]);
}

export async function loginStudentAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = studentLoginSchema.safeParse({ nationalId: formData.get("nationalId") });
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);
  const { nationalId } = parsed.data;

  const admin = createAdminClient();
  const { data: student, error } = await admin
    .from("students")
    .select("id, national_id, full_name, profile_id")
    .eq("national_id", nationalId)
    .maybeSingle();
  if (error) return actionError(UNEXPECTED_ERROR);

  if (!student) {
    // A teacher/admin typing their ID in the student tab must not be sent to registration.
    if ((await accountKinds(nationalId)).isStaff) return actionError(USE_STAFF_TAB);
    // Unknown ID → registration flow (pending/rejected state is shown there).
    await setRegistrationCookie(nationalId);
    redirect("/register");
  }

  let credentials: { email: string; password: string };
  try {
    credentials = await ensureStudentAccount(admin, student);
  } catch {
    return actionError(UNEXPECTED_ERROR);
  }

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword(credentials);
  if (signInError) return actionError(UNEXPECTED_ERROR);

  redirect(ROLE_HOME.student);
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function changePasswordAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await authorize("admin", "teacher", "supervisor");
  if (!user) return actionError("انتهت الجلسة، يرجى تسجيل الدخول مجدداً");

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return actionError(INVALID_INPUT, z.flattenError(parsed.error).fieldErrors);

  const supabase = await createClient();
  const verified = await signInStaff(supabase, user.nationalId, parsed.data.currentPassword);
  if (!verified) {
    return actionError(INVALID_INPUT, { currentPassword: ["كلمة المرور الحالية غير صحيحة"] });
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.newPassword });
  if (error) return actionError(UNEXPECTED_ERROR);

  return { ok: true, message: "تم تغيير كلمة المرور بنجاح" };
}
