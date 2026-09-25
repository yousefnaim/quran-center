import { describe, expect, it } from "vitest";

import { parseStudentFilters, parseStudentForm, toStudentRow } from "./schemas";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

const HALAQA_ID = "7d3f0c3e-2f1a-4b8e-9a51-0e7a2f3c9b11";

describe("student form", () => {
  it("normalizes a valid submission into a database row", () => {
    const result = parseStudentForm(
      form({
        fullName: "  أحمد   محمد  ",
        nationalId: "٤٢٩٩٦٢١٢٩",
        birthDate: "2012-05-01",
        guardianPhone: "059-123-4567",
        sponsorship: "candidate",
        memorizedJuz: "2.5",
        halaqaId: HALAQA_ID,
        guardianName: " محمد  أحمد ",
        guardianNationalId: "٩٠٣٥١١٧٢٣",
        guardianRelation: "والده",
        stage: "secondary",
        lastRecitationJuz: "29",
        lastAchievement: "الملك",
      }),
    );

    expect(result.success).toBe(true);
    expect(toStudentRow(result.data!)).toEqual({
      full_name: "أحمد محمد",
      national_id: "429962129",
      birth_date: "2012-05-01",
      guardian_phone: "0591234567",
      sponsorship: "candidate",
      memorized_juz: 2.5,
      halaqa_id: HALAQA_ID,
      guardian_name: "محمد  أحمد",
      guardian_national_id: "903511723",
      guardian_relation: "والده",
      stage: "secondary",
      last_recitation_juz: 29,
      last_achievement: "الملك",
    });
  });

  it("treats empty optional fields as null and defaults the rest", () => {
    const result = parseStudentForm(form({ fullName: "علي", nationalId: "123456789" }));
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      birthDate: null,
      guardianPhone: null,
      sponsorship: "none",
      memorizedJuz: 0,
      halaqaId: null,
      guardianName: null,
      guardianNationalId: null,
      guardianRelation: null,
      stage: null,
      lastRecitationJuz: null,
      lastAchievement: null,
    });
  });

  it.each([
    ["memorizedJuz", "31"],
    ["memorizedJuz", "2.3"],
    ["guardianPhone", "abc"],
    ["birthDate", "2999-01-01"],
    ["halaqaId", "not-a-uuid"],
    ["sponsorship", "vip"],
    ["stage", "university"],
    ["guardianNationalId", "9032119701"],
    ["lastRecitationJuz", "0"],
    ["lastRecitationJuz", "2.5"],
  ])("rejects invalid %s = %j", (field, value) => {
    const result = parseStudentForm(form({ fullName: "علي", nationalId: "123456789", [field]: value }));
    expect(result.success).toBe(false);
  });
});

describe("student filters", () => {
  it("drops unknown values and PostgREST control characters", () => {
    expect(parseStudentFilters({ q: "أحمد,(x)", halaqa: "bogus", sponsorship: "vip" })).toEqual({
      q: "أحمدx",
      halaqa: undefined,
      sponsorship: undefined,
    });
  });

  it("keeps valid values", () => {
    expect(parseStudentFilters({ q: ["٤٢٩"], halaqa: "none", sponsorship: "sponsored" })).toEqual({
      q: "429",
      halaqa: "none",
      sponsorship: "sponsored",
    });
  });
});
