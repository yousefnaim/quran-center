import { FlagIcon, GraduationCapIcon, TrophyIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { EXAM_GRADE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { formatExamSubject } from "../format";
import { summarizeStudentExams } from "../stats";
import type { ExamRecord } from "../types";
import { ExamScore, ExamStatusBadge } from "./exam-badges";

const DOT_COLORS = {
  candidate: "bg-gold",
  passed: "bg-success",
  failed: "bg-destructive",
  requested: "bg-warning",
  rejected: "bg-muted-foreground",
} as const;

/** The student's nominations, achievements per exam type, and full exam history. */
export function StudentExams({ records }: { records: ExamRecord[] }) {
  if (records.length === 0) return null;
  const { open, achievements, timeline } = summarizeStudentExams(records);

  return (
    <section aria-labelledby="exams-title" className="space-y-4">
      <h2 id="exams-title" className="flex items-center gap-2 text-lg font-semibold">
        <GraduationCapIcon className="size-5 text-primary" aria-hidden />
        اختباراتي
      </h2>

      {open.map((record) => (
        <div
          key={record.id}
          className="flex flex-col gap-4 rounded-2xl bg-card bg-linear-to-b from-gold/15 to-gold/5 p-4 shadow-soft ring-1 ring-gold/40 sm:flex-row sm:items-center"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
            <FlagIcon className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold text-foreground">
              أنت مرشّح لـ{record.type.name} — {formatExamSubject(record.type.scope, record)}
            </p>
            <p className="mt-1 text-muted-foreground">
              {record.exam_date ? `الموعد المتوقع: ${formatDate(record.exam_date)}` : "سيُحدَّد موعد الاختبار لاحقاً"}
              {" · "}بالتوفيق إن شاء الله
            </p>
          </div>
        </div>
      ))}

      {achievements.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="إنجازاتي في الاختبارات">
          {achievements.map((a) => (
            <li key={a.typeId} className="rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <TrophyIcon className="size-5" aria-hidden />
                </span>
                <p className="text-sm text-muted-foreground">{a.typeName}</p>
              </div>
              <p className="mt-3 text-lg leading-snug font-bold text-foreground">{a.label}</p>
              {a.grade && (
                <Badge variant="success" className="mt-2">
                  {EXAM_GRADE_LABELS[a.grade]}
                </Badge>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border">
        <h3 className="text-sm font-semibold text-muted-foreground">سجل الاختبارات</h3>
        <ol className="mt-4 space-y-5 border-s-2 border-border ps-6">
          {timeline.map((record) => (
            <li key={record.id} className="relative">
              <span
                className={cn(
                  "absolute -start-[31px] top-1.5 size-3 rounded-full ring-4 ring-card",
                  DOT_COLORS[record.status],
                )}
                aria-hidden
              />
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">
                  {record.type.name} — {formatExamSubject(record.type.scope, record)}
                </p>
                <ExamStatusBadge status={record.status} />
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                {record.exam_date && (
                  <span>
                    {record.status === "candidate" ? "متوقع: " : ""}
                    {formatDate(record.exam_date)}
                  </span>
                )}
                {record.score !== null && <ExamScore score={record.score} grade={record.grade} />}
              </p>
              {record.notes && <p className="mt-1 text-xs text-muted-foreground">{record.notes}</p>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
