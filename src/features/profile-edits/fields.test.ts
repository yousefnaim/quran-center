import { describe, expect, it } from "vitest";

import { diffEditable, formatFieldValue, missingFields, parseChanges, type EditableValues } from "./fields";
import { parseProfileEditForm } from "./schemas";

const current: EditableValues = {
  full_name: "أحمد محمد",
  birth_date: "2012-07-14",
  stage: "preparatory",
  guardian_name: "محمد أحمد",
  guardian_national_id: null,
  guardian_relation: "والده",
  guardian_phone: null,
};

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("profile edit fields", () => {
  it("diffs only changed fields, including cleared values", () => {
    expect(
      diffEditable(current, { ...current, stage: "secondary", guardian_phone: "0599123456", guardian_relation: null }),
    ).toEqual({ stage: "secondary", guardian_phone: "0599123456", guardian_relation: null });
    expect(diffEditable(current, { ...current })).toEqual({});
  });

  it("lists missing fields", () => {
    expect(missingFields(current)).toEqual(["guardian_national_id", "guardian_phone"]);
  });

  it("ignores unknown keys when reading stored changes", () => {
    expect(parseChanges({ full_name: "x", memorized_juz: 30, stage: null })).toEqual({ full_name: "x", stage: null });
    expect(parseChanges(null)).toEqual({});
    expect(parseChanges(["x"])).toEqual({});
  });

  it("formats values for display", () => {
    expect(formatFieldValue("stage", "dropped_out")).toBe("منقطع");
    expect(formatFieldValue("guardian_phone", null)).toBe("—");
  });
});

describe("profile edit form", () => {
  it("normalizes input into column values", () => {
    const result = parseProfileEditForm(
      form({
        fullName: " أحمد   محمد ",
        birthDate: "2012-07-14",
        stage: "secondary",
        guardianName: "محمد  أحمد",
        guardianNationalId: "٩٠٣٥١١٧٢٣",
        guardianRelation: "والده",
        guardianPhone: "059-912-3456",
      }),
    );
    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      full_name: "أحمد محمد",
      birth_date: "2012-07-14",
      stage: "secondary",
      guardian_name: "محمد أحمد",
      guardian_national_id: "903511723",
      guardian_relation: "والده",
      guardian_phone: "0599123456",
    });
  });

  it.each([
    ["fullName", "ع"],
    ["guardianNationalId", "12345"],
    ["stage", "university"],
    ["guardianPhone", "abc"],
  ])("rejects invalid %s = %j", (field, value) => {
    expect(parseProfileEditForm(form({ fullName: "أحمد محمد", [field]: value })).success).toBe(false);
  });
});
