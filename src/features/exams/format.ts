import type { ExamScope, ExamSubjectColumns } from "./types";

/** «جزء واحد»، «جزءان»، «5 أجزاء»، «15 جزءاً». */
export function formatJuzCount(count: number): string {
  if (count === 1) return "جزء واحد";
  if (count === 2) return "جزءان";
  if (count <= 10) return `${count} أجزاء`;
  return `${count} جزءاً`;
}

export function formatStudentCount(count: number): string {
  if (count === 1) return "طالب واحد";
  if (count === 2) return "طالبين";
  if (count <= 10) return `${count} طلاب`;
  return `${count} طالباً`;
}

/** «لا سجلات»، «سجل واحد»، «سجلان»، «5 سجلات»، «15 سجلاً». */
export function formatRecordCount(count: number): string {
  if (count === 0) return "لا سجلات";
  if (count === 1) return "سجل واحد";
  if (count === 2) return "سجلان";
  if (count <= 10) return `${count} سجلات`;
  return `${count} سجلاً`;
}

/** «نتيجة واحدة»، «نتيجتين»، «5 نتائج»، «15 نتيجة» (for use after «من»). */
export function formatResultCount(count: number): string {
  if (count === 1) return "نتيجة واحدة";
  if (count === 2) return "نتيجتين";
  if (count <= 10) return `${count} نتائج`;
  return `${count} نتيجة`;
}

/** What a record examines, in words. */
export function formatExamSubject(
  scope: ExamScope,
  subject: ExamSubjectColumns & { courseName?: string | null },
): string {
  if (scope === "juz") return subject.juz_count ? formatJuzCount(subject.juz_count) : "—";
  if (scope === "tajweed") return subject.courseName ?? "دورة أحكام";
  return subject.subject ?? "—";
}

export function nominationMessage(added: number, skipped: number, asRequest: boolean): string {
  const main = asRequest
    ? `أُرسل طلب ترشيح ${formatStudentCount(added)} للإدارة`
    : `تم ترشيح ${formatStudentCount(added)}`;
  return skipped > 0 ? `${main}، وتجاهل ${formatStudentCount(skipped)} لوجود ترشيح سابق` : main;
}
