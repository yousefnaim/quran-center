import { describe, expect, it } from "vitest";
import { markRemainingPresent, summarizeAttendance, type Participant } from "./model";
const people: Participant[] = [
  { id: "a", fullName: "أحمد", nationalId: "012345678", role: "student", status: null },
  { id: "b", fullName: "باسم", nationalId: "123456789", role: "student", status: "absent" },
  { id: "c", fullName: "خالد", nationalId: "123456780", role: "student", status: "late" },
];
describe("attendance behavior", () => {
  it("marks the full roster, preserves exceptions and does not depend on visible search results", () => {
    const original = { a: null, b: "absent", c: "late" } as const;
    expect(markRemainingPresent(people, original)).toEqual({ a: "present", b: "absent", c: "late" });
    expect(original.a).toBeNull();
  });
  it("counts all four states separately and never counts an unmarked row as absent", () => {
    const base = { ...people[0], date: "2026-10-01", scope: "حلقة", activity: "حفظ" };
    const rows = summarizeAttendance(
      ["present", "absent", "late", "excused", null].map((status) => ({
        ...base,
        status: status as Participant["status"],
      })),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ present: 1, absent: 1, late: 1, excused: 1 });
  });
});
