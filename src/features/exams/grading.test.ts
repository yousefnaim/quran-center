import { describe, expect, it } from "vitest";

import { gradeFor, suggestResult } from "./grading";

describe("gradeFor", () => {
  it.each([
    [100, "excellent"],
    [90, "excellent"],
    [89.99, "very_good"],
    [80, "very_good"],
    [79, "good"],
    [70, "good"],
    [69.5, "acceptable"],
    [60, "acceptable"],
  ] as const)("%s → %s", (score, grade) => {
    expect(gradeFor(score)).toBe(grade);
  });
});

describe("suggestResult", () => {
  it("passes exactly on the pass mark", () => {
    expect(suggestResult(60, 60)).toEqual({ status: "passed", grade: "acceptable" });
  });

  it("fails just below the pass mark, without a grade", () => {
    expect(suggestResult(59.5, 60)).toEqual({ status: "failed", grade: null });
  });

  it("respects a type's own pass mark", () => {
    expect(suggestResult(75, 80)).toEqual({ status: "failed", grade: null });
    expect(suggestResult(85, 80)).toEqual({ status: "passed", grade: "very_good" });
  });

  it("passes everyone when the pass mark is zero", () => {
    expect(suggestResult(0, 0)).toEqual({ status: "passed", grade: "acceptable" });
  });
});
