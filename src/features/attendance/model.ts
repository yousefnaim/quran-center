import type { Mark } from "./schemas";

export type Participant = {
  id: string;
  fullName: string;
  nationalId: string;
  role: "student" | "teacher" | "supervisor";
  status: Mark | null;
};
export type ReportDetail = Participant & { date: string; scope: string; activity: string };
export function markRemainingPresent(people: Participant[], marks: Record<string, Mark | null>) {
  return Object.fromEntries(people.map((p) => [p.id, marks[p.id] ?? "present"])) as Record<string, Mark | null>;
}
export function summarizeAttendance(rows: ReportDetail[]) {
  const grouped = new Map<string, Participant & Record<Mark, number>>();
  for (const row of rows) {
    if (!row.status) continue;
    const key = `${row.role}:${row.id}`;
    const item = grouped.get(key) ?? { ...row, present: 0, absent: 0, late: 0, excused: 0 };
    item[row.status]++;
    grouped.set(key, item);
  }
  return [...grouped.values()].sort((a, b) => a.fullName.localeCompare(b.fullName, "ar"));
}
