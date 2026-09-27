import { describe, expect, it } from "vitest";

import { courseChanges, courseUpdateRequestSchema, parseAttendanceForm, parseCourseForm } from "./schemas";

function form(fields: Record<string, string | string[]>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    for (const v of [value].flat()) data.append(key, v);
  }
  return data;
}

const VALID_COURSE = {
  name: "  دورة   التجويد الأولى ",
  level: "beginner",
  location: "المسجد",
  days: ["6", "1", "6"],
  startTime: "16:30",
  endTime: "17:30",
  startDate: "2026-10-01",
  endDate: "2026-12-31",
  notes: "",
};

describe("parseCourseForm", () => {
  it("normalizes a valid course", () => {
    const result = parseCourseForm(form(VALID_COURSE));
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ name: "دورة التجويد الأولى", days: [1, 6], notes: null, teacherIds: [] });
  });

  it("requires at least one day", () => {
    const result = parseCourseForm(form({ ...VALID_COURSE, days: [] }));
    expect(result.error?.issues[0]?.path).toEqual(["days"]);
  });

  it("rejects reversed times and dates on the right field", () => {
    const result = parseCourseForm(form({ ...VALID_COURSE, endTime: "16:00", endDate: "2026-09-01" }));
    expect(result.error?.issues.map((i) => i.path[0]).sort()).toEqual(["endDate", "endTime"]);
  });
});

describe("courseChanges", () => {
  const current = {
    location: "المسجد",
    days: [6, 1],
    start_time: "16:30:00",
    end_time: "17:30:00",
    start_date: "2026-10-01",
    end_date: "2026-12-31",
    notes: null,
  };

  it("keeps only changed fields", () => {
    const input = courseUpdateRequestSchema.parse({ ...VALID_COURSE, location: "قاعة المركز", endTime: "18:00" });
    expect(courseChanges(current, input)).toEqual({ location: "قاعة المركز", end_time: "18:00" });
  });

  it("is empty when nothing changed", () => {
    expect(courseChanges(current, courseUpdateRequestSchema.parse(VALID_COURSE))).toEqual({});
  });
});

describe("parseAttendanceForm", () => {
  const id = "00000000-0000-4000-8000-000000000001";

  it("collects marked students only", () => {
    const result = parseAttendanceForm(
      form({
        sessionDate: "2026-09-26",
        [`status:${id}`]: "present",
        "status:00000000-0000-4000-8000-000000000002": "",
      }),
    );
    expect(result.data?.entries).toEqual([{ student_id: id, status: "present" }]);
  });

  it("rejects unknown statuses", () => {
    expect(parseAttendanceForm(form({ sessionDate: "2026-09-26", [`status:${id}`]: "late" })).success).toBe(false);
  });
});
