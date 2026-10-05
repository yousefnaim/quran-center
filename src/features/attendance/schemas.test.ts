import { describe, expect, it } from "vitest";
import { centerToday } from "@/features/tajweed/schedule";
import { dateSchema, readReportFilters, saveSheetSchema } from "./schemas";
const id = "00000000-0000-4000-8000-000000000001";
const sheet = {
  kind: "students",
  halaqaId: id,
  date: centerToday(),
  activity: "",
  completed: false,
  revision: 0,
  entries: [{ id, status: null }],
} as const;
describe("attendance validation", () => {
  it("allows a partial draft but requires an activity and every mark to complete", () => {
    expect(saveSheetSchema.safeParse(sheet).success).toBe(true);
    expect(saveSheetSchema.safeParse({ ...sheet, completed: true }).success).toBe(false);
    expect(
      saveSheetSchema.safeParse({ ...sheet, activity: "مراجعة", completed: true, entries: [{ id, status: "late" }] })
        .success,
    ).toBe(true);
    expect(
      saveSheetSchema.safeParse({
        ...sheet,
        kind: "staff",
        halaqaId: null,
        completed: true,
        entries: [{ id, status: "excused" }],
      }).success,
    ).toBe(true);
  });
  it("rejects invalid dates, future dates, duplicate participants and scope mismatch", () => {
    expect(dateSchema.safeParse("2026-02-30").success).toBe(false);
    expect(dateSchema.safeParse("2999-01-01").success).toBe(false);
    expect(saveSheetSchema.safeParse({ ...sheet, entries: [...sheet.entries, ...sheet.entries] }).success).toBe(false);
    expect(saveSheetSchema.safeParse({ ...sheet, kind: "staff" }).success).toBe(false);
    expect(saveSheetSchema.safeParse({ ...sheet, entries: [{ id, status: "invalid" }] }).success).toBe(false);
  });
  it("validates report ranges and ignores filters for the other report kind", () => {
    expect(readReportFilters({ from: "2026-10-02", to: "2026-10-01" }).success).toBe(false);
    const parsed = readReportFilters({ kind: "staff", halaqa: id, role: "teacher", q: "٠١٢" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.halaqa).toBeUndefined();
      expect(parsed.data.q).toBe("012");
    }
  });
});
