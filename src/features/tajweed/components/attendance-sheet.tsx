"use client";

import { CalendarCheckIcon, CheckCheckIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";

import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFormAction } from "@/hooks/use-form-action";
import { formatDate } from "@/lib/format";
import { ATTENDANCE_LABELS, ATTENDANCE_VALUES, WEEKDAY_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { recordAttendanceAction } from "../actions";
import type { RosterStudent } from "../queries";
import { weekdayOf } from "../schedule";

type Status = (typeof ATTENDANCE_VALUES)[number];

type AttendanceSheetProps = {
  courseId: string;
  students: Pick<RosterStudent, "student_id" | "full_name">[];
  /** Past session dates, newest first. */
  sessions: string[];
  sessionDate: string | null;
  marks: Record<string, Status>;
  /** Session dates that already have attendance. */
  recorded: string[];
};

const STATUS_STYLES: Record<Status, string> = {
  present: "has-checked:bg-success has-checked:text-white",
  absent: "has-checked:bg-destructive has-checked:text-white",
  excused: "has-checked:bg-warning has-checked:text-warning-foreground",
};

function sessionLabel(date: string) {
  return `${WEEKDAY_LABELS[weekdayOf(date)]} ${formatDate(date)}`;
}

/** Session picker + per-student present/absent/excused marks. */
export function AttendanceSheet({ courseId, students, sessions, sessionDate, marks, recorded }: AttendanceSheetProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigating, startTransition] = useTransition();

  if (students.length === 0) return null;

  if (!sessionDate || sessions.length === 0) {
    return (
      <Empty className="rounded-2xl border border-dashed bg-card py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarCheckIcon />
          </EmptyMedia>
          <EmptyTitle>لا توجد جلسات بعد</EmptyTitle>
          <EmptyDescription>يُسجَّل الحضور ابتداءً من أول جلسة في الدورة.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const recordedSet = new Set(recorded);

  function selectSession(date: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("session", date);
    startTransition(() => router.replace(`${pathname}?${params}`, { scroll: false }));
  }

  return (
    <section
      aria-labelledby="attendance-title"
      className={cn("rounded-2xl bg-card p-5 shadow-soft ring-1 ring-border", navigating && "opacity-60")}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="attendance-title" className="flex items-center gap-2 font-semibold">
          <CalendarCheckIcon className="size-5 text-primary" aria-hidden />
          الحضور والغياب
        </h2>
        <Select value={sessionDate} onValueChange={selectSession}>
          <SelectTrigger className="w-full sm:w-64" aria-label="الجلسة">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sessions.map((date) => (
              <SelectItem key={date} value={date}>
                {sessionLabel(date)}
                {recordedSet.has(date) ? " ✓" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <AttendanceForm
        key={sessionDate}
        courseId={courseId}
        students={students}
        sessionDate={sessionDate}
        marks={marks}
      />
    </section>
  );
}

function AttendanceForm({
  courseId,
  students,
  sessionDate,
  marks,
}: Pick<AttendanceSheetProps, "courseId" | "students" | "marks"> & { sessionDate: string }) {
  const [statuses, setStatuses] = useState<Record<string, Status | undefined>>(marks);
  const { onSubmit, pending } = useFormAction(recordAttendanceAction.bind(null, courseId));

  const counts = ATTENDANCE_VALUES.map(
    (s) => [s, students.filter((st) => statuses[st.student_id] === s).length] as const,
  );
  const unmarked = students.filter((s) => !statuses[s.student_id]).length;

  return (
    <form onSubmit={onSubmit} noValidate className="mt-4">
      <input type="hidden" name="sessionDate" value={sessionDate} />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p>
          {counts.map(([status, count]) => (
            <span key={status} className="me-3">
              {ATTENDANCE_LABELS[status]}: <span className="tabular font-semibold text-foreground">{count}</span>
            </span>
          ))}
          {unmarked > 0 && (
            <span>
              بدون تسجيل: <span className="tabular font-semibold text-foreground">{unmarked}</span>
            </span>
          )}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setStatuses((prev) =>
              Object.fromEntries(students.map((s) => [s.student_id, prev[s.student_id] ?? "present"])),
            )
          }
        >
          <CheckCheckIcon data-icon="inline-start" />
          الباقي حاضر
        </Button>
      </div>

      <ul className="mt-3 divide-y rounded-xl border">
        {students.map((student) => (
          <li key={student.student_id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
            <span className="min-w-0 truncate text-sm font-medium">{student.full_name}</span>
            <fieldset className="flex shrink-0 overflow-hidden rounded-lg border">
              <legend className="sr-only">حضور {student.full_name}</legend>
              {ATTENDANCE_VALUES.map((status) => (
                <label
                  key={status}
                  className={cn(
                    "cursor-pointer border-e px-3 py-1.5 text-xs font-medium transition-colors last:border-e-0 hover:bg-muted has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-inset",
                    STATUS_STYLES[status],
                  )}
                >
                  <input
                    type="radio"
                    className="sr-only"
                    name={`status:${student.student_id}`}
                    value={status}
                    checked={statuses[student.student_id] === status}
                    onChange={() => setStatuses((prev) => ({ ...prev, [student.student_id]: status }))}
                  />
                  {ATTENDANCE_LABELS[status]}
                </label>
              ))}
            </fieldset>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex justify-end">
        <SubmitButton pending={pending} disabled={unmarked === students.length}>
          حفظ الحضور
        </SubmitButton>
      </div>
    </form>
  );
}
