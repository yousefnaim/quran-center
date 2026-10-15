import { describe, expect, it } from "vitest";

import { centerYear, passRate, summarizeStudentExams } from "./stats";
import type { ExamRecord } from "./types";

function record(overrides: Partial<ExamRecord> & Pick<ExamRecord, "id">): ExamRecord {
  return {
    status: "candidate",
    score: null,
    grade: null,
    exam_date: null,
    notes: null,
    rejection_reason: null,
    created_at: "2026-01-01T10:00:00Z",
    updated_at: "2026-01-01T10:00:00Z",
    reviewed_at: null,
    juz_count: null,
    tajweed_course_id: null,
    subject: null,
    courseName: null,
    type: { id: "t-juz", name: "الاختبار المركزي", scope: "juz", pass_mark: 60 },
    student: { id: "s1", full_name: "طالب", national_id: "123456789", halaqa: null },
    requesterName: null,
    ...overrides,
  };
}

const tajweedType = { id: "t-taj", name: "اختبار الأحكام", scope: "tajweed", pass_mark: 70 } as const;

describe("centerYear", () => {
  it("uses the center's time zone (Asia/Hebron is ahead of UTC)", () => {
    expect(centerYear(new Date("2026-12-31T23:30:00Z"))).toBe(2027);
  });
});

describe("passRate", () => {
  it("rounds to a whole percent", () => {
    expect(passRate(2, 1)).toBe(67);
  });

  it("is null without results", () => {
    expect(passRate(0, 0)).toBeNull();
  });
});

describe("summarizeStudentExams", () => {
  const records = [
    record({ id: "a", status: "passed", juz_count: 5, score: 94, grade: "excellent", exam_date: "2026-03-01" }),
    record({ id: "b", status: "passed", juz_count: 10, score: 81, grade: "very_good", exam_date: "2026-06-01" }),
    record({ id: "c", status: "failed", juz_count: 15, score: 40, exam_date: "2026-09-01" }),
    record({ id: "d", status: "candidate", juz_count: 15, exam_date: "2026-11-01" }),
    record({
      id: "e",
      status: "passed",
      type: tajweedType,
      tajweed_course_id: "c1",
      courseName: "دورة النون",
      score: 75,
      grade: "good",
      exam_date: "2026-05-01",
    }),
  ];

  it("lists open nominations", () => {
    expect(summarizeStudentExams(records).open.map((r) => r.id)).toEqual(["d"]);
  });

  it("keeps the highest juz level per type and the passed course names", () => {
    expect(summarizeStudentExams(records).achievements).toEqual([
      { typeId: "t-taj", typeName: "اختبار الأحكام", scope: "tajweed", label: "دورة النون", grade: null },
      {
        typeId: "t-juz",
        typeName: "الاختبار المركزي",
        scope: "juz",
        label: "أعلى مستوى: 10 أجزاء",
        grade: "very_good",
      },
    ]);
  });

  it("orders the timeline newest first", () => {
    expect(summarizeStudentExams(records).timeline.map((r) => r.id)).toEqual(["d", "c", "b", "e", "a"]);
  });

  it("has no achievements before a first pass", () => {
    expect(summarizeStudentExams([records[3]!]).achievements).toEqual([]);
  });
});
