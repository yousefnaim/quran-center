import ExcelJS from "exceljs";

import { APP_NAME, APP_SUBTITLE, SPONSORSHIP_LABELS, STAGE_LABELS, TAJWEED_LEVEL_LABELS } from "@/lib/labels";

export type StudentExportRow = {
  full_name: string;
  national_id: string;
  birth_date: string | null;
  guardian_phone: string | null;
  sponsorship: keyof typeof SPONSORSHIP_LABELS;
  memorized_juz: number;
  halaqaName: string | null;
  teacherNames: string[];
  stage: keyof typeof STAGE_LABELS | null;
  guardian_name: string | null;
  guardian_national_id: string | null;
  guardian_relation: string | null;
  last_recitation_juz: number | null;
  last_achievement: string | null;
};

export type CourseExportRow = {
  full_name: string;
  national_id: string;
  stage: keyof typeof STAGE_LABELS | null;
  halaqa_name: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  present: number;
  absent: number;
  excused: number;
};

export type CourseExportInfo = {
  name: string;
  level: keyof typeof TAJWEED_LEVEL_LABELS;
  teacherNames: string[];
  schedule: string;
  location: string;
  period: string;
};

export type HalaqaExportRow = {
  name: string;
  teacherNames: string[];
  student_count: number;
  notes: string | null;
  whatsapp_url: string | null;
};

const BRAND = "FF0E7C6B";
const BRAND_SOFT = "FFE8F4F1";
const BORDER = { style: "thin" as const, color: { argb: "FFD9DEDB" } };

type Column = { header: string; key: string; width: number; numeric?: boolean };

export function buildSheet(
  workbook: ExcelJS.Workbook,
  sheetName: string,
  title: string,
  columns: Column[],
  rows: Record<string, string | number>[],
) {
  const sheet = workbook.addWorksheet(sheetName.slice(0, 31), {
    views: [{ rightToLeft: true, state: "frozen", ySplit: 3 }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  sheet.columns = columns.map(({ key, width }) => ({ key, width }));

  sheet.mergeCells(1, 1, 1, columns.length);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = `${APP_NAME} — ${title}`;
  titleCell.font = { name: "Arial", size: 14, bold: true, color: { argb: BRAND } };
  titleCell.alignment = { horizontal: "center", vertical: "middle" };
  sheet.getRow(1).height = 26;

  sheet.mergeCells(2, 1, 2, columns.length);
  const subtitleCell = sheet.getCell(2, 1);
  subtitleCell.value = `${APP_SUBTITLE} · عدد السجلات: ${rows.length}`;
  subtitleCell.font = { name: "Arial", size: 10, color: { argb: "FF6B7A77" } };
  subtitleCell.alignment = { horizontal: "center" };

  const header = sheet.getRow(3);
  header.values = columns.map((c) => c.header);
  header.height = 22;
  header.eachCell((cell) => {
    cell.font = { name: "Arial", bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: BRAND } };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.border = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER };
  });

  rows.forEach((row, index) => {
    const excelRow = sheet.addRow(row);
    excelRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const column = columns[colNumber - 1];
      cell.font = { name: "Arial", size: 11 };
      cell.alignment = { horizontal: column?.numeric ? "center" : "right", vertical: "middle" };
      cell.border = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER };
      if (index % 2 === 1) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: BRAND_SOFT } };
    });
  });

  sheet.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: columns.length } };
  return sheet;
}

export function newWorkbook() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = APP_NAME;
  workbook.created = new Date();
  return workbook;
}

export async function buildStudentsWorkbook(rows: StudentExportRow[], title = "كشف الطلاب"): Promise<Buffer> {
  const workbook = newWorkbook();
  buildSheet(
    workbook,
    "الطلاب",
    title,
    [
      { header: "#", key: "index", width: 6, numeric: true },
      { header: "اسم الطالب", key: "full_name", width: 32 },
      { header: "رقم الهوية", key: "national_id", width: 14, numeric: true },
      { header: "الحلقة", key: "halaqa", width: 28 },
      { header: "المحفّظ", key: "teachers", width: 30 },
      { header: "تاريخ الميلاد", key: "birth_date", width: 14, numeric: true },
      { header: "المرحلة", key: "stage", width: 12, numeric: true },
      { header: "الكفالة", key: "sponsorship", width: 11, numeric: true },
      { header: "إجمالي الحفظ (أجزاء)", key: "memorized_juz", width: 18, numeric: true },
      { header: "آخر سرد (جزء)", key: "last_recitation_juz", width: 13, numeric: true },
      { header: "آخر إنجاز", key: "last_achievement", width: 14 },
      { header: "اسم ولي الأمر", key: "guardian_name", width: 28 },
      { header: "هوية ولي الأمر", key: "guardian_national_id", width: 14, numeric: true },
      { header: "صلة القرابة", key: "guardian_relation", width: 11, numeric: true },
      { header: "هاتف ولي الأمر", key: "guardian_phone", width: 16, numeric: true },
    ],
    rows.map((row, i) => ({
      index: i + 1,
      full_name: row.full_name,
      // Kept as text so Excel does not strip leading zeros or use scientific notation.
      national_id: row.national_id,
      halaqa: row.halaqaName ?? "بدون حلقة",
      teachers: row.teacherNames.join("، ") || "—",
      birth_date: row.birth_date ?? "—",
      stage: row.stage ? STAGE_LABELS[row.stage] : "—",
      sponsorship: SPONSORSHIP_LABELS[row.sponsorship],
      memorized_juz: Number(row.memorized_juz),
      last_recitation_juz: row.last_recitation_juz ?? "—",
      last_achievement: row.last_achievement ?? "—",
      guardian_name: row.guardian_name ?? "—",
      guardian_national_id: row.guardian_national_id ?? "—",
      guardian_relation: row.guardian_relation ?? "—",
      guardian_phone: row.guardian_phone ?? "—",
    })),
  );
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

export async function buildHalaqatWorkbook(rows: HalaqaExportRow[]): Promise<Buffer> {
  const workbook = newWorkbook();
  buildSheet(
    workbook,
    "الحلقات",
    "جدول الحلقات",
    [
      { header: "#", key: "index", width: 6, numeric: true },
      { header: "الحلقة", key: "name", width: 32 },
      { header: "المحفّظون", key: "teachers", width: 40 },
      { header: "عدد الطلاب", key: "student_count", width: 12, numeric: true },
      { header: "ملاحظات", key: "notes", width: 36 },
      { header: "رابط قروب الواتساب", key: "whatsapp_url", width: 44 },
    ],
    rows.map((row, i) => ({
      index: i + 1,
      name: row.name,
      teachers: row.teacherNames.join("، ") || "—",
      student_count: row.student_count,
      notes: row.notes ?? "",
      whatsapp_url: row.whatsapp_url ?? "—",
    })),
  );
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

export async function buildCourseWorkbook(course: CourseExportInfo, rows: CourseExportRow[]): Promise<Buffer> {
  const workbook = newWorkbook();
  const sheet = buildSheet(
    workbook,
    "طلاب الدورة",
    course.name,
    [
      { header: "#", key: "index", width: 6, numeric: true },
      { header: "اسم الطالب", key: "full_name", width: 32 },
      { header: "رقم الهوية", key: "national_id", width: 14, numeric: true },
      { header: "المرحلة", key: "stage", width: 12, numeric: true },
      { header: "الحلقة", key: "halaqa", width: 28 },
      { header: "اسم ولي الأمر", key: "guardian_name", width: 28 },
      { header: "هاتف ولي الأمر", key: "guardian_phone", width: 16, numeric: true },
      { header: "حضور", key: "present", width: 9, numeric: true },
      { header: "غياب", key: "absent", width: 9, numeric: true },
      { header: "بعذر", key: "excused", width: 9, numeric: true },
      { header: "نسبة الحضور", key: "rate", width: 12, numeric: true },
    ],
    rows.map((row, i) => {
      const total = row.present + row.absent + row.excused;
      return {
        index: i + 1,
        full_name: row.full_name,
        national_id: row.national_id,
        stage: row.stage ? STAGE_LABELS[row.stage] : "—",
        halaqa: row.halaqa_name ?? "بدون حلقة",
        guardian_name: row.guardian_name ?? "—",
        guardian_phone: row.guardian_phone ?? "—",
        present: row.present,
        absent: row.absent,
        excused: row.excused,
        rate: total ? `${Math.round((row.present / total) * 100)}%` : "—",
      };
    }),
  );

  // Course facts under the table.
  sheet.addRow([]);
  for (const [label, value] of [
    ["المستوى", TAJWEED_LEVEL_LABELS[course.level]],
    ["المحفّظون", course.teacherNames.join("، ") || "—"],
    ["الموعد", course.schedule],
    ["المكان", course.location],
    ["المدة", course.period],
  ]) {
    const row = sheet.addRow([label, value]);
    row.getCell(1).font = { name: "Arial", bold: true, color: { argb: BRAND } };
    row.getCell(2).font = { name: "Arial" };
    sheet.mergeCells(row.number, 2, row.number, 6);
  }

  return Buffer.from(await workbook.xlsx.writeBuffer());
}

/** RFC 5987 Content-Disposition so Arabic file names survive every browser. */
export function xlsxResponse(buffer: Buffer, fileName: string) {
  const encoded = encodeURIComponent(fileName);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="export.xlsx"; filename*=UTF-8''${encoded}`,
      "Cache-Control": "no-store",
    },
  });
}
