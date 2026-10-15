import { describe, expect, it } from "vitest";

import {
  examSubjectKey,
  parseExamFilters,
  parseExamRecordForm,
  parseExamTypeForm,
  parseNominationForm,
  toExamRecordRow,
} from "./schemas";

function form(fields: Record<string, string | string[]>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    for (const v of [value].flat()) data.append(key, v);
  }
  return data;
}

const STUDENT = "6f1c2a3b-4d5e-4f60-8a71-92b3c4d5e6f7";
const COURSE = "0a1b2c3d-4e5f-4a60-9b71-c2d3e4f5a6b7";

describe("parseExamTypeForm", () => {
  it("normalizes a valid type", () => {
    const result = parseExamTypeForm(
      form({ name: "  الاختبار   المركزي ", scope: "juz", passMark: "٦٠", description: "" }),
    );
    expect(result.data).toEqual({ name: "الاختبار المركزي", scope: "juz", passMark: 60, description: null });
  });

  it("rejects a pass mark above 100", () => {
    const result = parseExamTypeForm(form({ name: "اختبار", scope: "general", passMark: "120" }));
    expect(result.error?.issues[0]?.path).toEqual(["passMark"]);
  });
});

describe("parseNominationForm", () => {
  it("reads a juz nomination", () => {
    const result = parseNominationForm(form({ studentIds: [STUDENT], juzCount: "١٠", examDate: "", notes: "" }), "juz");
    expect(result).toEqual({
      success: true,
      data: {
        studentIds: [STUDENT],
        examDate: null,
        notes: null,
        juz_count: 10,
        tajweed_course_id: null,
        subject: null,
      },
    });
  });

  it("ignores subject fields of other scopes", () => {
    const result = parseNominationForm(
      form({ studentIds: [STUDENT], tajweedCourseId: COURSE, juzCount: "5" }),
      "tajweed",
    );
    expect(result.success && result.data).toMatchObject({ juz_count: null, tajweed_course_id: COURSE });
  });

  it("reports both the subject and the student list", () => {
    const result = parseNominationForm(form({ juzCount: "31" }), "juz");
    expect(result.success).toBe(false);
    expect(!result.success && Object.keys(result.fieldErrors).sort()).toEqual(["juzCount", "studentIds"]);
  });

  it("requires a course for tajweed and text for general", () => {
    const tajweed = parseNominationForm(form({ studentIds: [STUDENT] }), "tajweed");
    const general = parseNominationForm(form({ studentIds: [STUDENT], subject: " " }), "general");
    expect(!tajweed.success && tajweed.fieldErrors.tajweedCourseId).toEqual(["اختر دورة الأحكام"]);
    expect(!general.success && Object.keys(general.fieldErrors)).toEqual(["subject"]);
  });
});

describe("parseExamRecordForm", () => {
  const result = (fields: Record<string, string>) =>
    parseExamRecordForm(form({ intent: "result", juzCount: "5", examDate: "2026-10-01", ...fields }), "juz");

  it.each([
    ["٨٧", 87],
    ["87.5", 87.5],
    ["87,5", 87.5],
    ["100", 100],
  ])("accepts the score %s", (score, expected) => {
    const parsed = result({ score, status: "passed", grade: "very_good" });
    expect(parsed.success && parsed.data.intent === "result" && parsed.data.score).toBe(expected);
  });

  it("rejects a score above 100", () => {
    const parsed = result({ score: "101", status: "passed", grade: "excellent" });
    expect(!parsed.success && Object.keys(parsed.fieldErrors)).toEqual(["score"]);
  });

  it("asks for a grade when the admin marks a pass", () => {
    const parsed = result({ score: "55", status: "passed", grade: "" });
    expect(!parsed.success && parsed.fieldErrors.grade).toEqual(["اختر تقدير الطالب"]);
  });

  it("drops the grade of a fail", () => {
    const parsed = result({ score: "40", status: "failed", grade: "good" });
    expect(parsed.success && toExamRecordRow(parsed.data)).toEqual({
      juz_count: 5,
      tajweed_course_id: null,
      subject: null,
      exam_date: "2026-10-01",
      notes: null,
      status: "failed",
      score: 40,
      grade: null,
    });
  });

  it("requires the exam date of a result", () => {
    const parsed = result({ score: "70", status: "passed", grade: "good", examDate: "" });
    expect(!parsed.success && Object.keys(parsed.fieldErrors)).toEqual(["examDate"]);
  });

  it("turns a record back into a candidate, clearing the result", () => {
    const parsed = parseExamRecordForm(form({ intent: "candidate", juzCount: "5", examDate: "", score: "90" }), "juz");
    expect(parsed.success && toExamRecordRow(parsed.data)).toEqual({
      juz_count: 5,
      tajweed_course_id: null,
      subject: null,
      exam_date: null,
      notes: null,
      status: "candidate",
      score: null,
      grade: null,
    });
  });
});

describe("impossible dates and unknown intent", () => {
  it("rejects an impossible nomination date", () => {
    const parsed = parseNominationForm(form({ studentIds: [STUDENT], juzCount: "5", examDate: "2026-02-30" }), "juz");
    expect(!parsed.success && parsed.fieldErrors.examDate).toEqual(["تاريخ غير صالح"]);
  });

  it("rejects an impossible result date", () => {
    const parsed = parseExamRecordForm(
      form({ intent: "result", juzCount: "5", examDate: "2026-04-31", score: "70", status: "passed", grade: "good" }),
      "juz",
    );
    expect(!parsed.success && Object.keys(parsed.fieldErrors)).toEqual(["examDate"]);
  });

  it("rejects a record form without a valid intent", () => {
    const missing = parseExamRecordForm(form({ juzCount: "5", score: "90" }), "juz");
    const unknown = parseExamRecordForm(form({ intent: "other", juzCount: "5" }), "juz");
    expect(!missing.success && missing.fieldErrors.intent).toEqual(["اختر نوع الحفظ"]);
    expect(unknown.success).toBe(false);
  });
});

describe("examSubjectKey", () => {
  it("treats spacing differences in a free-text subject as the same exam", () => {
    const a = examSubjectKey("t", { juz_count: null, tajweed_course_id: null, subject: "سورة  البقرة " });
    const b = examSubjectKey("t", { juz_count: null, tajweed_course_id: null, subject: "سورة البقرة" });
    expect(a).toBe(b);
  });

  it("separates juz levels", () => {
    const five = examSubjectKey("t", { juz_count: 5, tajweed_course_id: null, subject: null });
    const ten = examSubjectKey("t", { juz_count: 10, tajweed_course_id: null, subject: null });
    expect(five).not.toBe(ten);
  });
});

describe("parseExamFilters", () => {
  it("keeps valid filters and drops the rest", () => {
    expect(parseExamFilters({ q: "أحمد,()", status: "passed", type: "nope", halaqa: STUDENT })).toEqual({
      q: "أحمد",
      status: "passed",
      type: undefined,
      halaqa: STUDENT,
    });
    expect(parseExamFilters({ status: "requested" }).status).toBeUndefined();
  });
});
