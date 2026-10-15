/**
 * Seeds the first admin account (and optional demo data) through the
 * Supabase Admin API, because auth users cannot be created from plain SQL.
 *
 *   npm run seed:admin          # admin only, from ADMIN_* env vars
 *   npm run seed:demo           # admin + demo halaqat, teachers, students, a supervisor, a tajweed course and exams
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

type StaffRole = "admin" | "teacher" | "supervisor";

async function ensureStaff(role: StaffRole, nationalId: string, fullName: string, password: string) {
  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("national_id", nationalId)
    .in("role", ["admin", "teacher", "supervisor"])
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
  if (role === "supervisor") {
    const { error: supervisorError } = await supabase
      .from("supervisors")
      .insert({ id: data.user.id, stages: ["preparatory"] });
    if (supervisorError) throw supervisorError;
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
  const teacherIds: string[] = [];
  for (const [index, halaqa] of DEMO_HALAQAT.entries()) {
    const teacherId = await ensureStaff("teacher", halaqa.teacher.id, halaqa.teacher.name, "teacher123");
    teacherIds.push(teacherId);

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
      stage: (["primary", "preparatory", "secondary"] as const)[i % 3],
    }));
    const { error } = await supabase.from("students").upsert(students, { onConflict: "national_id" });
    if (error) throw error;
    console.log(`✓ ${halaqa.name}: ${students.length} students`);
  }

  await ensureStaff("supervisor", "450000001", "عبد الرحمن يوسف أبو ريا", "supervisor123");
  await seedTajweedCourse(teacherIds[0]);
  await seedExams();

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

/** One running course taught by the first demo teacher, with students from every halaqa. */
async function seedTajweedCourse(teacherId: string | undefined) {
  const name = "دورة أحكام التجويد — المستوى الأول";
  const { data: existing } = await supabase.from("tajweed_courses").select("id").eq("name", name).maybeSingle();
  if (existing) {
    console.log("• tajweed course already exists");
    return;
  }

  const today = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const { data: course, error } = await supabase
    .from("tajweed_courses")
    .insert({
      name,
      level: "beginner",
      location: "مصلى المسجد الرئيسي",
      days: [6, 1],
      start_time: "16:30",
      end_time: "17:30",
      start_date: iso(new Date(today.getTime() - 21 * 86_400_000)),
      end_date: iso(new Date(today.getTime() + 60 * 86_400_000)),
    })
    .select("id")
    .single();
  if (error) throw error;

  if (teacherId) await supabase.from("tajweed_course_teachers").insert({ course_id: course.id, teacher_id: teacherId });

  const { data: students } = await supabase
    .from("students")
    .select("id")
    .like("national_id", "42000%")
    .order("national_id")
    .limit(6);
  const { error: enrollError } = await supabase
    .from("tajweed_enrollments")
    .insert((students ?? []).map((s) => ({ course_id: course.id, student_id: s.id })));
  if (enrollError) throw enrollError;
  console.log(`✓ tajweed course with ${students?.length ?? 0} students`);
}

/** Two exam types with a few nominations and results for the demo students. */
async function seedExams() {
  const { data: existing } = await supabase
    .from("exam_types")
    .select("id")
    .eq("name", "الاختبار المركزي")
    .maybeSingle();
  if (existing) {
    console.log("• exams already exist");
    return;
  }

  const { data: types, error } = await supabase
    .from("exam_types")
    .insert([
      { name: "الاختبار المركزي", scope: "juz", pass_mark: 60, description: "اختبار الحفظ المعتمد بين المراكز" },
      { name: "اختبار الأحكام", scope: "tajweed", pass_mark: 70 },
    ])
    .select("id, scope");
  if (error) throw error;
  const juzType = types.find((t) => t.scope === "juz")!;
  const tajweedType = types.find((t) => t.scope === "tajweed")!;

  const { data: students } = await supabase
    .from("students")
    .select("id")
    .like("national_id", "42000%")
    .order("national_id")
    .limit(6);
  const { data: course } = await supabase
    .from("tajweed_courses")
    .select("id")
    .eq("name", "دورة أحكام التجويد — المستوى الأول")
    .maybeSingle();

  const ids = (students ?? []).map((s) => s.id);
  const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  const rows: Database["public"]["Tables"]["student_exams"]["Insert"][] = [];
  if (ids[0]) {
    rows.push(
      {
        student_id: ids[0],
        exam_type_id: juzType.id,
        juz_count: 5,
        status: "passed",
        score: 94,
        grade: "excellent",
        exam_date: day(-30),
      },
      { student_id: ids[0], exam_type_id: juzType.id, juz_count: 10, status: "candidate", exam_date: day(30) },
    );
  }
  if (ids[1])
    rows.push({
      student_id: ids[1],
      exam_type_id: juzType.id,
      juz_count: 5,
      status: "failed",
      score: 52,
      exam_date: day(-30),
    });
  if (ids[2]) rows.push({ student_id: ids[2], exam_type_id: juzType.id, juz_count: 5, status: "candidate" });
  if (ids[3] && course) {
    rows.push({
      student_id: ids[3],
      exam_type_id: tajweedType.id,
      tajweed_course_id: course.id,
      status: "passed",
      score: 81,
      grade: "very_good",
      exam_date: day(-10),
    });
  }

  const { error: recordsError } = await supabase.from("student_exams").insert(rows);
  if (recordsError) throw recordsError;
  console.log(`✓ 2 exam types with ${rows.length} records`);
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
