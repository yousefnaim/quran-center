/**
 * One-off import of the center's roster sheet («كشف طلاب المركز»).
 *
 *   npx tsx scripts/import-students.ts "<file.xlsx>"            # dry run: report only
 *   npx tsx scripts/import-students.ts "<file.xlsx>" --apply    # write to Supabase
 *
 * - One halaqa per teacher, named «حلقة <teacher>» (teacher accounts are created later).
 * - «إجمالي الحفظ» holds the juz the student reached (memorizing from juz 30 backwards),
 *   so the stored count is 31 − N.
 * - Rows that cannot be imported safely (missing/invalid/duplicate national ID, «شهيد»)
 *   are written to a review workbook instead; existing national IDs are skipped.
 */
import ExcelJS from "exceljs";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import path from "node:path";

import type { Database, TablesInsert } from "../src/lib/supabase/database.types";

config({ path: ".env.local" });

const [, , filePath, ...flags] = process.argv;
const APPLY = flags.includes("--apply");
if (!filePath) {
  console.error('Usage: npx tsx scripts/import-students.ts "<file.xlsx>" [--apply]');
  process.exit(1);
}

type Stage = Database["public"]["Enums"]["study_stage"];
type Sponsorship = Database["public"]["Enums"]["sponsorship_status"];

const COLUMNS = {
  nationalId: "هوية الطالب",
  name: "اسم الطالب",
  birthDate: "تاريخ الميلاد",
  guardianId: "هوية ولي الأمر",
  guardianName: "اسم ولي الأمر",
  relation: "صلة القرابة",
  sponsorship: "نوع الكفالة",
  stage: "المرحلة",
  teacher: "اسم المعلم",
  lastRecitation: "آخر سرد",
  total: "إجمالي الحفظ",
  lastAchievement: "آخر إنجاز",
} as const;

const STAGES: Record<string, Stage> = {
  الإبتدائي: "primary",
  الابتدائي: "primary",
  الإعدادي: "preparatory",
  الاعدادي: "preparatory",
  الثانوية: "secondary",
  الثانوي: "secondary",
  منقطع: "dropped_out",
};
const SPONSORSHIPS: Record<string, Sponsorship> = { مكفول: "sponsored", مرشح: "candidate", مرشّح: "candidate" };

const clean = (v: unknown) => {
  if (v == null) return null;
  const raw =
    typeof v === "object"
      ? v instanceof Date
        ? v.toISOString().slice(0, 10)
        : ((v as { result?: unknown; text?: unknown }).result ?? (v as { text?: unknown }).text ?? "")
      : v;
  const s = String(raw)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/\s+/g, " ")
    .trim();
  return s === "" ? null : s;
};

/** Accepts YYYY-MM-DD, D/M/YYYY and D\M\YYYY; rejects implausible years. */
function parseDate(value: string | null): { date: string | null; note?: string } {
  if (!value) return { date: null };
  let y: number, m: number, d: number;
  const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const dmy = value.match(/^(\d{1,2})[/\\.-](\d{1,2})[/\\.-](\d{4})$/);
  if (iso) [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else if (dmy) [d, m, y] = [Number(dmy[1]), Number(dmy[2]), Number(dmy[3])];
  else return { date: null, note: `تاريخ ميلاد غير مفهوم «${value}» — تُرك فارغاً` };

  const date = new Date(Date.UTC(y, m - 1, d));
  const valid = date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  if (!valid || y < 1990 || date > new Date()) {
    return { date: null, note: `تاريخ ميلاد غير منطقي «${value}» — تُرك فارغاً` };
  }
  const iso8601 = date.toISOString().slice(0, 10);
  return iso8601 === value
    ? { date: iso8601 }
    : { date: iso8601, note: `تاريخ الميلاد «${value}» فُسّر كـ ${iso8601}` };
}

function juzNumber(value: string | null): number | null {
  const n = value == null ? NaN : Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 30 ? n : null;
}

type Deferred = { row: number; name: string | null; nationalId: string | null; teacher: string | null; reason: string };
type Note = { row: number; name: string; note: string };

async function main() {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);
  const sheet = workbook.worksheets[0];

  // Locate the header row by its "student ID" column.
  let headerRow = 0;
  const colIndex: Record<string, number> = {};
  sheet.eachRow((row, n) => {
    if (headerRow) return;
    const values = row.values as unknown[];
    if (values.some((v) => clean(v) === COLUMNS.nationalId)) {
      headerRow = n;
      values.forEach((v, i) => {
        const label = clean(v);
        if (label) colIndex[label] = i;
      });
    }
  });
  if (!headerRow) throw new Error(`Header row with «${COLUMNS.nationalId}» not found`);
  for (const label of Object.values(COLUMNS)) {
    if (!colIndex[label]) throw new Error(`Missing column «${label}»`);
  }

  type Parsed = {
    row: number;
    nationalId: string | null;
    name: string | null;
    teacher: string | null;
    rawStage: string | null;
    data: Omit<TablesInsert<"students">, "national_id" | "full_name" | "halaqa_id">;
  };

  const parsed: Parsed[] = [];
  const notes: Note[] = [];
  sheet.eachRow((row, n) => {
    if (n <= headerRow) return;
    const get = (label: string) => clean(row.getCell(colIndex[label]).value);
    const name = get(COLUMNS.name);
    const nationalId = get(COLUMNS.nationalId);
    if (!name && !nationalId) return;

    const birth = parseDate(get(COLUMNS.birthDate));
    if (birth.note && name) notes.push({ row: n, name, note: birth.note });

    const guardianIdRaw = get(COLUMNS.guardianId);
    const guardianId = guardianIdRaw && /^\d{9}$/.test(guardianIdRaw) ? guardianIdRaw : null;
    if (guardianIdRaw && !guardianId && name) {
      notes.push({ row: n, name, note: `هوية ولي الأمر «${guardianIdRaw}» ليست 9 أرقام — تُركت فارغة` });
    }

    const reached = juzNumber(get(COLUMNS.total));
    const relation = get(COLUMNS.relation);
    const achievement = get(COLUMNS.lastAchievement);
    const guardianName = get(COLUMNS.guardianName);

    parsed.push({
      row: n,
      nationalId,
      name,
      teacher: get(COLUMNS.teacher),
      rawStage: get(COLUMNS.stage),
      data: {
        birth_date: birth.date,
        guardian_national_id: guardianId,
        guardian_name: guardianName && guardianName.length >= 2 ? guardianName : null,
        guardian_relation: relation && relation.length >= 2 ? relation.slice(0, 30) : null,
        sponsorship: SPONSORSHIPS[get(COLUMNS.sponsorship) ?? ""] ?? "none",
        stage: STAGES[get(COLUMNS.stage) ?? ""] ?? null,
        memorized_juz: reached ? 31 - reached : 0,
        last_recitation_juz: juzNumber(get(COLUMNS.lastRecitation)),
        last_achievement: achievement ? achievement.slice(0, 60) : null,
      },
    });
  });

  // Rows that must not be imported automatically.
  const deferred: Deferred[] = [];
  const idCounts = new Map<string, number>();
  for (const p of parsed) if (p.nationalId) idCounts.set(p.nationalId, (idCounts.get(p.nationalId) ?? 0) + 1);

  const importable = parsed.filter((p) => {
    const defer = (reason: string) => {
      deferred.push({ row: p.row, name: p.name, nationalId: p.nationalId, teacher: p.teacher, reason });
      return false;
    };
    if (!p.name) return defer("بدون اسم");
    if (!p.nationalId) return defer("بدون رقم هوية");
    if (!/^\d{9}$/.test(p.nationalId)) return defer(`رقم الهوية «${p.nationalId}» ليس 9 أرقام`);
    if (p.rawStage === "شهيد") return defer("المرحلة «شهيد» — لم يُضف كطالب فعّال");
    if ((idCounts.get(p.nationalId) ?? 0) > 1) return defer("رقم الهوية مكرر في الملف — يحتاج مراجعة");
    if (p.rawStage && !STAGES[p.rawStage]) return defer(`مرحلة غير معروفة «${p.rawStage}»`);
    return true;
  });

  const halaqaNames = [...new Set(importable.map((p) => p.teacher).filter(Boolean))].map((t) => `حلقة ${t}`);

  console.log(`File: ${path.basename(filePath)} — ${parsed.length} rows`);
  console.log(`Importable students: ${importable.length}`);
  console.log(`  without halaqa (no teacher): ${importable.filter((p) => !p.teacher).length}`);
  console.log(`Deferred rows: ${deferred.length}`);
  const reasons = deferred.reduce<Record<string, number>>((m, d) => ((m[d.reason] = (m[d.reason] ?? 0) + 1), m), {});
  for (const [reason, count] of Object.entries(reasons)) console.log(`  ${count} × ${reason}`);
  console.log(`Notes (imported with fixes): ${notes.length}`);
  for (const n of notes) console.log(`  row ${n.row} ${n.name}: ${n.note}`);
  console.log(`Halaqat (${halaqaNames.length}):`);
  for (const name of halaqaNames) {
    console.log(`  ${name}: ${importable.filter((p) => `حلقة ${p.teacher}` === name).length} students`);
  }

  // Review workbook next to the source file.
  const report = new ExcelJS.Workbook();
  const addSheet = (title: string, columns: { header: string; key: string; width: number }[], rows: object[]) => {
    const ws = report.addWorksheet(title, { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.columns = columns;
    ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0E7C6B" } };
    ws.addRows(rows);
  };
  addSheet(
    "مؤجّلون",
    [
      { header: "صف في الملف الأصلي", key: "row", width: 12 },
      { header: "اسم الطالب", key: "name", width: 32 },
      { header: "هوية الطالب", key: "nationalId", width: 14 },
      { header: "اسم المعلم", key: "teacher", width: 28 },
      { header: "السبب", key: "reason", width: 40 },
    ],
    deferred,
  );
  addSheet(
    "ملاحظات",
    [
      { header: "صف في الملف الأصلي", key: "row", width: 12 },
      { header: "اسم الطالب", key: "name", width: 32 },
      { header: "الملاحظة", key: "note", width: 60 },
    ],
    notes,
  );
  const reportPath = path.join(path.dirname(filePath), "تقرير استيراد الطلاب - للمراجعة.xlsx");
  await report.xlsx.writeFile(reportPath);
  console.log(`Review workbook: ${reportPath}`);

  if (!APPLY) {
    console.log("\nDry run only — nothing was written. Re-run with --apply to import.");
    return;
  }

  const supabase = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: existingHalaqat, error: hErr } = await supabase.from("halaqat").select("id, name");
  if (hErr) throw hErr;
  const halaqaIds = new Map(existingHalaqat.map((h) => [h.name, h.id]));
  const missing = halaqaNames.filter((n) => !halaqaIds.has(n));
  if (missing.length) {
    const { data, error } = await supabase
      .from("halaqat")
      .insert(missing.map((name) => ({ name })))
      .select("id, name");
    if (error) throw error;
    for (const h of data) halaqaIds.set(h.name, h.id);
  }
  console.log(`\nHalaqat: ${missing.length} created, ${halaqaNames.length - missing.length} already existed`);

  const { data: existingStudents, error: sErr } = await supabase.from("students").select("national_id");
  if (sErr) throw sErr;
  const existingIds = new Set(existingStudents.map((s) => s.national_id));

  const rows: TablesInsert<"students">[] = importable
    .filter((p) => !existingIds.has(p.nationalId!))
    .map((p) => ({
      ...p.data,
      national_id: p.nationalId!,
      full_name: p.name!,
      halaqa_id: p.teacher ? (halaqaIds.get(`حلقة ${p.teacher}`) ?? null) : null,
    }));

  for (let i = 0; i < rows.length; i += 100) {
    const { error } = await supabase.from("students").insert(rows.slice(i, i + 100));
    if (error) throw error;
  }
  console.log(`Students: ${rows.length} inserted, ${importable.length - rows.length} skipped (already exist)`);
}

main().catch((error) => {
  console.error("Import failed:", error);
  process.exit(1);
});
