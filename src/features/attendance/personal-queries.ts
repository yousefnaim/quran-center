import "server-only";
import { authorize } from "@/features/auth/session";
import { createClient } from "@/lib/supabase/server";
import { personalAttendanceSchema, type PersonalAttendance } from "./personal-history";

/** The database derives identity from auth.uid(); no person ID is accepted. */
export async function getMyAttendance(): Promise<PersonalAttendance[]> {
  if (!(await authorize("student", "teacher"))) throw new Error("غير مصرح بعرض سجل الحضور");
  const db = await createClient();
  const rows: PersonalAttendance[] = [];
  for (let start = 0; ; start += 500) {
    const { data, error } = await db
      .rpc("my_center_attendance")
      .order("attendance_date", { ascending: false })
      .order("sheet_id")
      .range(start, start + 499);
    if (error) throw error;
    rows.push(...personalAttendanceSchema.array().parse(data));
    if (data.length < 500) break;
  }
  return rows;
}
