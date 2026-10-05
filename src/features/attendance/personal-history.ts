import { z } from "zod";
import { MARKS, type Mark } from "./schemas";

export const personalAttendanceSchema = z.object({
  sheet_id: z.uuid(),
  attendance_date: z.iso.date(),
  status: z.enum(MARKS),
  scope_name: z.string(),
  activity: z.string(),
});
export type PersonalAttendance = z.infer<typeof personalAttendanceSchema>;

export function filterPersonalAttendance(rows: PersonalAttendance[], from: string, to: string, status: string) {
  return rows.filter(
    (row) =>
      (!from || row.attendance_date >= from) &&
      (!to || row.attendance_date <= to) &&
      (status === "all" || row.status === status),
  );
}
export function personalAttendanceCounts(rows: PersonalAttendance[]) {
  const counts: Record<Mark, number> = { present: 0, absent: 0, late: 0, excused: 0 };
  for (const row of rows) counts[row.status]++;
  return counts;
}
const weekday = new Intl.DateTimeFormat("ar-EG", { weekday: "long", timeZone: "Asia/Hebron" });
export function attendanceWeekday(date: string) {
  return weekday.format(new Date(`${date}T12:00:00+02:00`));
}
