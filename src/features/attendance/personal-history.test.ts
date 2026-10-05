import { describe, expect, it } from "vitest";
import {
  attendanceWeekday,
  filterPersonalAttendance,
  personalAttendanceCounts,
  type PersonalAttendance,
} from "./personal-history";
const rows: PersonalAttendance[] = [
  {
    sheet_id: "00000000-0000-0000-0000-000000000001",
    attendance_date: "2026-10-05",
    status: "late",
    scope_name: "حلقة أ",
    activity: "تسميع",
  },
  {
    sheet_id: "00000000-0000-0000-0000-000000000002",
    attendance_date: "2026-10-04",
    status: "absent",
    scope_name: "حلقة أ",
    activity: "مراجعة",
  },
  {
    sheet_id: "00000000-0000-0000-0000-000000000003",
    attendance_date: "2026-09-30",
    status: "present",
    scope_name: "حلقة سابقة",
    activity: "حفظ",
  },
  {
    sheet_id: "00000000-0000-0000-0000-000000000004",
    attendance_date: "2026-09-29",
    status: "excused",
    scope_name: "حلقة سابقة",
    activity: "حفظ",
  },
];
describe("personal attendance history", () => {
  it("uses inclusive date boundaries and preserves latest-first order", () => {
    expect(filterPersonalAttendance(rows, "2026-09-30", "2026-10-04", "all").map((r) => r.status)).toEqual([
      "absent",
      "present",
    ]);
  });
  it("combines status with period, with empty bounds meaning all history", () => {
    expect(filterPersonalAttendance(rows, "2026-10-01", "", "present")).toEqual([]);
    expect(filterPersonalAttendance(rows, "", "", "excused")).toEqual([rows[3]]);
  });
  it("counts only actual recorded days, including all four statuses", () => {
    expect(personalAttendanceCounts(rows)).toEqual({ present: 1, absent: 1, late: 1, excused: 1 });
    expect(personalAttendanceCounts([])).toEqual({ present: 0, absent: 0, late: 0, excused: 0 });
  });
  it("formats the weekday in the center timezone at month boundaries", () => {
    expect(attendanceWeekday("2026-10-05")).toBe("الاثنين");
    expect(attendanceWeekday("2024-02-29")).toBe("الخميس");
  });
});
