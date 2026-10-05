import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const fixtures = vi.hoisted(() => ({ tables: {} as Record<string, Record<string, unknown>[]> }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: (table: string) => {
      let rows = [...(fixtures.tables[table] ?? [])];
      const builder = {
        select: () => builder,
        eq: (key: string, value: unknown) => {
          rows = rows.filter((r) => r[key] === value);
          return builder;
        },
        gte: (key: string, value: string) => {
          rows = rows.filter((r) => String(r[key]) >= value);
          return builder;
        },
        lte: (key: string, value: string) => {
          rows = rows.filter((r) => String(r[key]) <= value);
          return builder;
        },
        in: (key: string, values: unknown[]) => {
          rows = rows.filter((r) => values.includes(r[key]));
          return builder;
        },
        order: () => builder,
        range: async (from: number, to: number) => ({ data: rows.slice(from, to + 1), error: null }),
        maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
        limit: async (n: number) => ({ data: rows.slice(0, n), error: null }),
      };
      return builder;
    },
  }),
}));
import { loadSheet, reportDetails } from "./queries";
import { readReportFilters } from "./schemas";

beforeEach(() => {
  fixtures.tables = {};
});
describe("attendance reads", () => {
  it("reports completed sheets only, with period, scope, and search filters", async () => {
    fixtures.tables.attendance_sheets = [
      {
        id: "completed",
        kind: "students",
        scope_key: "00000000-0000-4000-8000-000000000001",
        scope_name: "حلقة",
        attendance_date: "2026-10-01",
        completed: true,
        activity: "تسميع",
      },
      {
        id: "draft",
        kind: "students",
        scope_key: "00000000-0000-4000-8000-000000000001",
        scope_name: "حلقة",
        attendance_date: "2026-10-01",
        completed: false,
      },
      { id: "old", kind: "students", attendance_date: "2026-09-01", completed: true },
    ];
    fixtures.tables.attendance_entries = [
      {
        sheet_id: "completed",
        participant_key: "student",
        full_name: "أحمد",
        national_id: "012345678",
        participant_role: "student",
        status: "late",
      },
      {
        sheet_id: "completed",
        participant_key: "other",
        full_name: "خالد",
        national_id: "123456789",
        participant_role: "student",
        status: "present",
      },
      {
        sheet_id: "draft",
        participant_key: "student",
        full_name: "أحمد",
        national_id: "012345678",
        participant_role: "student",
        status: "absent",
      },
    ];
    const parsed = readReportFilters({
      from: "2026-10-01",
      to: "2026-10-05",
      q: "012",
      halaqa: "00000000-0000-4000-8000-000000000001",
      state: "draft",
    });
    if (!parsed.success) throw new Error("invalid fixture");
    const rows = await reportDetails(parsed.data);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "late", scope: "حلقة", activity: "تسميع", date: "2026-10-01" });
  });
  it("loads a saved roster across API pages without substituting today's students", async () => {
    fixtures.tables.attendance_sheets = [
      { id: "saved", kind: "students", halaqa_id: "halaqa", attendance_date: "2026-10-01" },
    ];
    fixtures.tables.attendance_entries = Array.from({ length: 501 }, (_, i) => ({
      sheet_id: "saved",
      participant_key: String(i),
      full_name: `طالب ${i}`,
      national_id: String(i),
      participant_role: "student",
      status: i === 500 ? "excused" : null,
    }));
    fixtures.tables.students = [{ id: "new", full_name: "طالب جديد", halaqa_id: "halaqa" }];
    const data = await loadSheet("students", "2026-10-01", "halaqa");
    expect(data.people).toHaveLength(501);
    expect(data.people.find((p) => p.id === "500")?.status).toBe("excused");
    expect(data.people.some((p) => p.id === "new")).toBe(false);
  });
});
