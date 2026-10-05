import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import type { Participant, ReportDetail } from "./model";
import type { ReportFilters } from "./schemas";

export type Sheet = Tables<"attendance_sheets">;
export type SheetData = { sheet: Sheet | null; people: Participant[]; changes: Tables<"attendance_changes">[] };
const toPerson = (e: Tables<"attendance_entries">): Participant => ({
  id: e.participant_key,
  fullName: e.full_name,
  nationalId: e.national_id,
  role: e.participant_role as Participant["role"],
  status: e.status,
});

/** Page through every result: PostgREST's default cap must never truncate a roster or report. */
export async function loadSheet(kind: "students" | "staff", date: string, halaqaId: string | null): Promise<SheetData> {
  const db = await createClient();
  let query = db.from("attendance_sheets").select("*").eq("kind", kind).eq("attendance_date", date);
  query =
    kind === "students"
      ? query.eq("halaqa_id", halaqaId ?? "")
      : query.eq("scope_key", "00000000-0000-0000-0000-000000000000");
  const { data: sheet, error } = await query.maybeSingle();
  if (error) throw error;
  if (sheet) {
    const people: Participant[] = [];
    for (let start = 0; ; start += 500) {
      const result = await db
        .from("attendance_entries")
        .select("*")
        .eq("sheet_id", sheet.id)
        .order("participant_key")
        .range(start, start + 499);
      if (result.error) throw result.error;
      people.push(...result.data.map(toPerson));
      if (result.data.length < 500) break;
    }
    const { data: changes, error: auditError } = await db
      .from("attendance_changes")
      .select("*")
      .eq("sheet_id", sheet.id)
      .order("revision", { ascending: false })
      .limit(50);
    if (auditError) throw auditError;
    return { sheet, people: people.sort((a, b) => a.fullName.localeCompare(b.fullName, "ar")), changes };
  }
  if (kind === "staff") {
    const people: Participant[] = [];
    for (let start = 0; ; start += 500) {
      const result = await db
        .from("profiles")
        .select("id,full_name,national_id,role,teacher:teachers(is_active),supervisor:supervisors(is_active)")
        .in("role", ["teacher", "supervisor"])
        .order("id")
        .range(start, start + 499);
      if (result.error) throw result.error;
      for (const p of result.data)
        if ((p.role === "teacher" && p.teacher?.is_active) || (p.role === "supervisor" && p.supervisor?.is_active))
          people.push({
            id: p.id,
            fullName: p.full_name,
            nationalId: p.national_id,
            role: p.role as "teacher" | "supervisor",
            status: null,
          });
      if (result.data.length < 500) break;
    }
    return { sheet: null, changes: [], people: people.sort((a, b) => a.fullName.localeCompare(b.fullName, "ar")) };
  }
  const people: Participant[] = [];
  for (let start = 0; ; start += 500) {
    const result = await db
      .from("students")
      .select("id, full_name, national_id")
      .eq("halaqa_id", halaqaId ?? "")
      .order("id")
      .range(start, start + 499);
    if (result.error) throw result.error;
    people.push(
      ...result.data.map((p): Participant => ({
        id: p.id,
        fullName: p.full_name,
        nationalId: p.national_id,
        role: "student",
        status: null,
      })),
    );
    if (result.data.length < 500) break;
  }
  return { sheet: null, changes: [], people: people.sort((a, b) => a.fullName.localeCompare(b.fullName, "ar")) };
}

export async function listSheets(filters: ReportFilters): Promise<Sheet[]> {
  const db = await createClient();
  const rows: Sheet[] = [];
  for (let start = 0; ; start += 500) {
    let query = db
      .from("attendance_sheets")
      .select("*")
      .eq("kind", filters.kind)
      .gte("attendance_date", filters.from)
      .lte("attendance_date", filters.to);
    if (filters.halaqa) query = query.eq("scope_key", filters.halaqa);
    if (filters.state !== "all") query = query.eq("completed", filters.state === "completed");
    const result = await query
      .order("attendance_date", { ascending: false })
      .order("id")
      .range(start, start + 499);
    if (result.error) throw result.error;
    rows.push(...result.data);
    if (result.data.length < 500) break;
  }
  return rows;
}

export async function reportDetails(filters: ReportFilters): Promise<ReportDetail[]> {
  const db = await createClient();
  const sheets = await listSheets({ ...filters, state: "completed" });
  const rows: ReportDetail[] = [];
  // Batch IDs to keep URLs bounded; RLS applies to both sheets and entries.
  for (let offset = 0; offset < sheets.length; offset += 100) {
    const batch = sheets.slice(offset, offset + 100);
    const byId = new Map(batch.map((s) => [s.id, s]));
    for (let start = 0; ; start += 500) {
      let query = db
        .from("attendance_entries")
        .select("*")
        .in(
          "sheet_id",
          batch.map((s) => s.id),
        );
      if (filters.role) query = query.eq("participant_role", filters.role);
      const result = await query
        .order("sheet_id")
        .order("participant_key")
        .range(start, start + 499);
      if (result.error) throw result.error;
      for (const entry of result.data) {
        const person = toPerson(entry);
        const sheet = byId.get(entry.sheet_id)!;
        if (filters.q && !`${person.fullName} ${person.nationalId}`.includes(filters.q)) continue;
        rows.push({ ...person, date: sheet.attendance_date, scope: sheet.scope_name, activity: sheet.activity });
      }
      if (result.data.length < 500) break;
    }
  }
  return rows;
}
