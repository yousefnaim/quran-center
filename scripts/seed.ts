/**
 * Seeds the first admin account (and optional demo data) through the
 * Supabase Admin API, because auth users cannot be created from plain SQL.
 *
 *   npm run seed:admin          # admin only, from ADMIN_* env vars
 *   npm run seed:demo           # admin + demo halaqat, teachers and students
 */
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

import { staffEmail } from "../src/features/auth/credentials";
import type { Database } from "../src/lib/supabase/database.types";

config({ path: ".env.local" });

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env var ${name} (see .env.example)`);
  return value;
}

const supabase = createClient<Database>(required("NEXT_PUBLIC_SUPABASE_URL"), required("SUPABASE_SECRET_KEY"), {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function ensureStaff(role: "admin" | "teacher", nationalId: string, fullName: string, password: string) {
  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("national_id", nationalId)
    .in("role", ["admin", "teacher"])
    .maybeSingle();
  if (existing) {
    console.log(`• ${role} ${nationalId} already exists`);
    return existing.id;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email: staffEmail(nationalId),
    password,
    email_confirm: true,
    app_metadata: { role },
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) throw error ?? new Error("createUser failed");

  const { error: profileError } = await supabase
    .from("profiles")
    .insert({ id: data.user.id, role, national_id: nationalId, full_name: fullName });
  if (profileError) {
    await supabase.auth.admin.deleteUser(data.user.id);
    throw profileError;
  }
  if (role === "teacher") {
    const { error: teacherError } = await supabase.from("teachers").insert({ id: data.user.id });
    if (teacherError) throw teacherError;
  }

  console.log(`✓ created ${role} ${nationalId} (${fullName})`);
  return data.user.id;
}

const DEMO_HALAQAT = [
  { name: "حلقة علي بن أبي طالب", teacher: { id: "400000001", name: "خليل إبراهيم الشرفا" } },
  { name: "حلقة عمر بن الخطاب", teacher: { id: "400000002", name: "باسم شادي عمر طه" } },
  { name: "حلقة أبي بكر الصديق", teacher: { id: "400000003", name: "محمد زاهر قلجة" } },
];

const FIRST_NAMES = ["أحمد", "محمد", "يوسف", "عبد الله", "عمر", "خالد", "إبراهيم", "حمزة", "زيد", "مصطفى"];
const FAMILY_NAMES = ["أبو كميل", "شبانة", "الحصري", "كلخ", "طه", "أبو حية", "سكيك", "المطوق"];

async function seedDemo() {
  for (const [index, halaqa] of DEMO_HALAQAT.entries()) {
    const teacherId = await ensureStaff("teacher", halaqa.teacher.id, halaqa.teacher.name, "teacher123");

    const { data: existing } = await supabase.from("halaqat").select("id").eq("name", halaqa.name).maybeSingle();
    let halaqaId = existing?.id;
    if (!halaqaId) {
      const { data, error } = await supabase.from("halaqat").insert({ name: halaqa.name }).select("id").single();
      if (error) throw error;
      halaqaId = data.id;
    }
    await supabase.from("halaqa_teachers").upsert({ halaqa_id: halaqaId, teacher_id: teacherId });

    const students = Array.from({ length: 8 }, (_, i) => ({
      national_id: String(420000000 + index * 100 + i),
      full_name: `${FIRST_NAMES[(i + index) % FIRST_NAMES.length]} ${FIRST_NAMES[(i * 3) % FIRST_NAMES.length]} ${FAMILY_NAMES[(i + index * 2) % FAMILY_NAMES.length]}`,
      birth_date: `${2010 + (i % 6)}-0${(i % 9) + 1}-15`,
      guardian_phone: `0599${String(100000 + index * 100 + i)}`,
      sponsorship: (["none", "candidate", "sponsored"] as const)[i % 3],
      memorized_juz: (i * 1.5) % 30,
      halaqa_id: halaqaId,
    }));
    const { error } = await supabase.from("students").upsert(students, { onConflict: "national_id" });
    if (error) throw error;
    console.log(`✓ ${halaqa.name}: ${students.length} students`);
  }

  const { data: pending } = await supabase
    .from("registration_requests")
    .select("id")
    .eq("national_id", "430000001")
    .maybeSingle();
  if (!pending) {
    const { error } = await supabase.from("registration_requests").insert({
      national_id: "430000001",
      full_name: "حمزة يوسف المطوق",
      birth_date: "2013-03-10",
      guardian_phone: "0597000001",
    });
    if (error) throw error;
    console.log("✓ 1 pending registration request");
  }
}

async function main() {
  await ensureStaff(
    "admin",
    required("ADMIN_NATIONAL_ID"),
    process.env.ADMIN_FULL_NAME ?? "مدير المركز",
    required("ADMIN_PASSWORD"),
  );
  if (process.argv.includes("--demo")) await seedDemo();
}

main().catch((error) => {
  console.error("Seeding failed:", error);
  process.exit(1);
});
