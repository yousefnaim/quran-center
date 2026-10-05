import { buildSheet, newWorkbook } from "@/features/exports/students-workbook";
import { ROLE_LABELS } from "@/lib/labels";
import { MARKS, MARK_LABELS } from "./schemas";
import { summarizeAttendance, type ReportDetail } from "./model";

export async function buildAttendanceWorkbook(rows: ReportDetail[], period: string) {
  const workbook = newWorkbook();
  buildSheet(
    workbook,
    "ملخص الحضور",
    `الحضور والغياب — ${period}`,
    [
      { header: "الاسم", key: "name", width: 30 },
      { header: "رقم الهوية", key: "nationalId", width: 16 },
      { header: "الدور", key: "role", width: 14 },
      ...MARKS.map((mark) => ({ header: MARK_LABELS[mark], key: mark, width: 12, numeric: true })),
    ],
    summarizeAttendance(rows).map((row) => ({
      name: row.fullName,
      nationalId: row.nationalId,
      role: ROLE_LABELS[row.role],
      present: row.present,
      absent: row.absent,
      late: row.late,
      excused: row.excused,
    })),
  );
  buildSheet(
    workbook,
    "تفاصيل الحضور",
    `تفاصيل الحضور — ${period}`,
    [
      { header: "التاريخ", key: "date", width: 16 },
      { header: "الحلقة / الكشف", key: "scope", width: 25 },
      { header: "النشاط", key: "activity", width: 35 },
      { header: "الاسم", key: "name", width: 30 },
      { header: "رقم الهوية", key: "nationalId", width: 16 },
      { header: "الدور", key: "role", width: 14 },
      { header: "الحالة", key: "status", width: 14 },
    ],
    rows.map((row) => ({
      date: row.date,
      scope: row.scope,
      activity: row.activity,
      name: row.fullName,
      nationalId: row.nationalId,
      role: ROLE_LABELS[row.role],
      status: row.status ? MARK_LABELS[row.status] : "غير مسجل",
    })),
  );
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
