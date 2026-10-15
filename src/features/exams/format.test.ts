import { describe, expect, it } from "vitest";

import {
  formatExamSubject,
  formatJuzCount,
  formatRecordCount,
  formatResultCount,
  formatStudentCount,
  nominationMessage,
} from "./format";

describe("formatJuzCount", () => {
  it.each([
    [1, "جزء واحد"],
    [2, "جزءان"],
    [3, "3 أجزاء"],
    [10, "10 أجزاء"],
    [11, "11 جزءاً"],
    [30, "30 جزءاً"],
  ])("%i → %s", (n, text) => {
    expect(formatJuzCount(n)).toBe(text);
  });
});

describe("formatStudentCount", () => {
  it.each([
    [1, "طالب واحد"],
    [2, "طالبين"],
    [7, "7 طلاب"],
    [12, "12 طالباً"],
  ])("%i → %s", (n, text) => {
    expect(formatStudentCount(n)).toBe(text);
  });
});

describe("formatRecordCount", () => {
  it.each([
    [0, "لا سجلات"],
    [1, "سجل واحد"],
    [2, "سجلان"],
    [3, "3 سجلات"],
    [10, "10 سجلات"],
    [11, "11 سجلاً"],
  ])("%i → %s", (n, text) => {
    expect(formatRecordCount(n)).toBe(text);
  });
});

describe("formatResultCount", () => {
  it.each([
    [1, "نتيجة واحدة"],
    [2, "نتيجتين"],
    [3, "3 نتائج"],
    [10, "10 نتائج"],
    [11, "11 نتيجة"],
  ])("%i → %s", (n, text) => {
    expect(formatResultCount(n)).toBe(text);
  });
});

describe("formatExamSubject", () => {
  const none = { juz_count: null, tajweed_course_id: null, subject: null };

  it("describes each scope", () => {
    expect(formatExamSubject("juz", { ...none, juz_count: 5 })).toBe("5 أجزاء");
    expect(formatExamSubject("tajweed", { ...none, tajweed_course_id: "x", courseName: "دورة النون" })).toBe(
      "دورة النون",
    );
    expect(formatExamSubject("general", { ...none, subject: "سورة الملك" })).toBe("سورة الملك");
  });

  it("falls back when a course name is hidden", () => {
    expect(formatExamSubject("tajweed", { ...none, tajweed_course_id: "x", courseName: null })).toBe("دورة أحكام");
  });
});

describe("nominationMessage", () => {
  it("counts admin nominations", () => {
    expect(nominationMessage(7, 0, false)).toBe("تم ترشيح 7 طلاب");
  });

  it("mentions skipped students", () => {
    expect(nominationMessage(3, 1, false)).toBe("تم ترشيح 3 طلاب، وتجاهل طالب واحد لوجود ترشيح سابق");
  });

  it("phrases teacher requests", () => {
    expect(nominationMessage(1, 0, true)).toBe("أُرسل طلب ترشيح طالب واحد للإدارة");
  });
});
