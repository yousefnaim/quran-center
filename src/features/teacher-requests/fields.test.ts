import { describe, expect, it } from "vitest";

import { formatRequestValue, parsePayload, splitStudentChanges } from "./fields";

const base = {
  full_name: "أحمد محمد",
  birth_date: "2012-07-14",
  stage: "preparatory",
  sponsorship: "candidate",
  halaqa_id: "h1",
  guardian_name: "محمد",
  guardian_national_id: null,
  guardian_relation: "والده",
  guardian_phone: null,
  memorized_juz: 3,
  last_recitation_juz: 28,
  last_achievement: "الملك",
};

describe("splitStudentChanges", () => {
  it("separates memorization progress from details needing approval", () => {
    const { details, progress } = splitStudentChanges(base, {
      ...base,
      full_name: "أحمد محمد علي",
      guardian_phone: "0599155187",
      memorized_juz: 4,
      last_achievement: "المجادلة",
    });
    expect(details).toEqual({ full_name: "أحمد محمد علي", guardian_phone: "0599155187" });
    expect(progress).toEqual({ memorized_juz: 4, last_achievement: "المجادلة" });
  });

  it("reports nothing when nothing changed (numbers compared by value)", () => {
    expect(splitStudentChanges(base, { ...base, memorized_juz: "3" as unknown as number })).toEqual({
      details: {},
      progress: {},
    });
  });
});

describe("request payloads", () => {
  it("keeps only known fields", () => {
    expect(parsePayload({ full_name: "x", memorized_juz: 2, profile_id: "hack", stage: null })).toEqual({
      full_name: "x",
      memorized_juz: 2,
      stage: null,
    });
    expect(parsePayload(null)).toEqual({});
  });

  it("formats labels, halaqa names and empty values", () => {
    const halaqat = new Map([["h1", "حلقة علي"]]);
    expect(formatRequestValue("sponsorship", "sponsored", halaqat)).toBe("مكفول");
    expect(formatRequestValue("stage", "secondary", halaqat)).toBe("الثانوية");
    expect(formatRequestValue("halaqa_id", "h1", halaqat)).toBe("حلقة علي");
    expect(formatRequestValue("guardian_phone", null, halaqat)).toBe("—");
  });
});
