import type { ExamGrade } from "./types";

const GRADE_FLOORS: [number, ExamGrade][] = [
  [90, "excellent"],
  [80, "very_good"],
  [70, "good"],
];

/** Grade of a passing score; anything under 70 that still passed is «مقبول». */
export function gradeFor(score: number): ExamGrade {
  return GRADE_FLOORS.find(([floor]) => score >= floor)?.[1] ?? "acceptable";
}

/** Suggested result for a score; the admin may still change it before saving. */
export function suggestResult(
  score: number,
  passMark: number,
): { status: "passed" | "failed"; grade: ExamGrade | null } {
  return score >= passMark ? { status: "passed", grade: gradeFor(score) } : { status: "failed", grade: null };
}
