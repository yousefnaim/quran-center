import { describe, expect, it } from "vitest";

import { firstStepWithErrors, readRegistrationForm, registrationFormSchema, stepErrors } from "./schemas";

const complete = {
  fullName: "أحمد محمد علي حسن",
  birthDate: "2013-04-20",
  stage: "preparatory",
  guardianName: "محمد علي حسن",
  guardianNationalId: "903511723",
  guardianRelation: "والده",
  guardianPhone: "0599155187",
};

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("registration form", () => {
  it("accepts a complete submission", () => {
    const result = registrationFormSchema.safeParse(readRegistrationForm(form(complete)));
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ stage: "preparatory", guardianPhone: "0599155187" });
  });

  it("validates only the current step before moving on", () => {
    const studentOnly = form({ fullName: complete.fullName, birthDate: complete.birthDate, stage: complete.stage });
    expect(stepErrors(studentOnly, 0)).toEqual({});
    expect(Object.keys(stepErrors(studentOnly, 1)).sort()).toEqual(
      ["guardianName", "guardianNationalId", "guardianPhone", "guardianRelation"].sort(),
    );
  });

  it.each([
    ["fullName", "أحمد محمد"],
    ["birthDate", ""],
    ["stage", "dropped_out"],
  ])("step 1 rejects %s = %j", (field, value) => {
    expect(stepErrors(form({ ...complete, [field]: value }), 0)).toHaveProperty(field);
  });

  it.each([
    ["guardianName", ""],
    ["guardianNationalId", "12345"],
    ["guardianRelation", ""],
    ["guardianPhone", "0529155187"],
  ])("step 2 rejects %s = %j", (field, value) => {
    expect(stepErrors(form({ ...complete, [field]: value }), 1)).toHaveProperty(field);
  });

  it("finds the first step that has server errors", () => {
    expect(firstStepWithErrors({ guardianPhone: ["x"] })).toBe(1);
    expect(firstStepWithErrors({ guardianPhone: ["x"], fullName: ["y"] })).toBe(0);
    expect(firstStepWithErrors({})).toBe(-1);
    expect(firstStepWithErrors(undefined)).toBe(-1);
  });
});
