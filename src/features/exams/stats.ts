import { formatExamSubject, formatJuzCount } from "./format";
import type { ExamGrade, ExamRecord, ExamScope } from "./types";

const yearFormatter = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Hebron", year: "numeric" });

/** The current year at the center, for «this year» statistics. */
export function centerYear(date = new Date()): number {
  return Number(yearFormatter.format(date));
}

export function passRate(passed: number, failed: number): number | null {
  const total = passed + failed;
  return total === 0 ? null : Math.round((passed * 100) / total);
}

export type ExamAchievement = {
  typeId: string;
  typeName: string;
  scope: ExamScope;
  label: string;
  grade: ExamGrade | null;
};

const dateOf = (r: ExamRecord) => r.exam_date ?? r.created_at.slice(0, 10);

function achievementFor(passed: ExamRecord[]): ExamAchievement {
  const { type } = passed[0]!;
  const base = { typeId: type.id, typeName: type.name, scope: type.scope };
  if (type.scope === "juz") {
    const best = passed.reduce((a, b) => ((b.juz_count ?? 0) > (a.juz_count ?? 0) ? b : a));
    return { ...base, label: `أعلى مستوى: ${formatJuzCount(best.juz_count ?? 0)}`, grade: best.grade };
  }
  if (type.scope === "tajweed") {
    const names = [...new Set(passed.map((r) => formatExamSubject("tajweed", r)))];
    return { ...base, label: names.join("، "), grade: null };
  }
  const latest = passed.reduce((a, b) => (dateOf(b) > dateOf(a) ? b : a));
  return { ...base, label: formatExamSubject("general", latest), grade: latest.grade };
}

/** Splits a student's records into open nominations, one achievement per type, and a newest-first timeline. */
export function summarizeStudentExams(records: ExamRecord[]) {
  const timeline = [...records].sort(
    (a, b) => dateOf(b).localeCompare(dateOf(a)) || b.created_at.localeCompare(a.created_at),
  );

  const passedByType = new Map<string, ExamRecord[]>();
  for (const r of records) {
    if (r.status !== "passed") continue;
    passedByType.set(r.type.id, [...(passedByType.get(r.type.id) ?? []), r]);
  }
  const achievements = [...passedByType.values()]
    .map(achievementFor)
    .sort((a, b) => a.typeName.localeCompare(b.typeName, "ar"));

  return { open: timeline.filter((r) => r.status === "candidate"), achievements, timeline };
}
