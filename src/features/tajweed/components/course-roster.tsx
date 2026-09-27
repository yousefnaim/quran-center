"use client";

import { ClockIcon, SearchXIcon, UserRoundMinusIcon, UsersRoundIcon } from "lucide-react";
import { useMemo } from "react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { StageBadge } from "@/features/students/components/stage-badge";
import { unenrollStudentAction } from "../actions";
import type { RosterStudent } from "../queries";
import { RequestRemovalDialog } from "./request-removal-dialog";

type Mode = "admin" | "teacher" | "supervisor";

type CourseRosterProps = {
  courseId: string;
  students: RosterStudent[];
  mode: Mode;
  /** Students with a pending removal request (teacher view). */
  pendingRemovalIds?: string[];
};

function attendanceRate(s: RosterStudent) {
  const total = s.present + s.absent + s.excused;
  return total ? Math.round((s.present / total) * 100) : null;
}

function AttendanceSummary({ student }: { student: RosterStudent }) {
  const rate = attendanceRate(student);
  if (rate === null) return <span className="text-muted-foreground">لا يوجد</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      <Badge variant={rate >= 75 ? "success" : rate >= 50 ? "warning" : "destructive"} className="tabular">
        {rate}%
      </Badge>
      <span className="text-muted-foreground">
        <span className="tabular">{student.present}</span> حضور · <span className="tabular">{student.absent}</span> غياب
        {student.excused > 0 && (
          <>
            {" "}
            · <span className="tabular">{student.excused}</span> بعذر
          </>
        )}
      </span>
    </span>
  );
}

function RowAction({
  courseId,
  student,
  mode,
  pendingRemoval,
}: {
  courseId: string;
  student: RosterStudent;
  mode: Mode;
  pendingRemoval: boolean;
}) {
  if (mode === "supervisor") return null;

  if (mode === "admin") {
    return (
      <ConfirmDialog
        title="إزالة الطالب من الدورة"
        description={
          <>
            ستتم إزالة <strong className="text-foreground">{student.full_name}</strong> من الدورة وحذف سجل حضوره فيها.
            يبقى الطالب في المركز وحلقته.
          </>
        }
        confirmLabel="تأكيد الإزالة"
        onConfirm={() => unenrollStudentAction(courseId, student.student_id)}
        trigger={
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label={`إزالة ${student.full_name} من الدورة`}
          >
            <UserRoundMinusIcon />
          </Button>
        }
      />
    );
  }

  if (pendingRemoval) {
    return (
      <Badge variant="warning">
        <ClockIcon />
        بانتظار الإزالة
      </Badge>
    );
  }

  return (
    <RequestRemovalDialog
      courseId={courseId}
      student={student}
      trigger={
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          aria-label={`طلب إزالة ${student.full_name}`}
        >
          <UserRoundMinusIcon />
        </Button>
      }
    />
  );
}

const NO_PENDING: string[] = [];

/** Students of a course with attendance totals; actions depend on the viewer. */
export function CourseRoster({ courseId, students, mode, pendingRemovalIds = NO_PENDING }: CourseRosterProps) {
  const pending = useMemo(() => new Set(pendingRemovalIds), [pendingRemovalIds]);

  const columns = useMemo<DataTableColumn<RosterStudent>[]>(
    () => [
      {
        id: "index",
        header: "#",
        cell: ({ row, table }) => {
          const { pageIndex, pageSize } = table.store.state.pagination;
          const position = table.getRowModel().rows.findIndex((r) => r.id === row.id);
          return <span className="tabular text-muted-foreground">{pageIndex * pageSize + position + 1}</span>;
        },
        enableSorting: false,
        meta: { className: "w-12" },
      },
      {
        accessorKey: "full_name",
        header: "الاسم",
        sortFn: "arabic",
        cell: ({ row }) => <span className="font-medium">{row.original.full_name}</span>,
      },
      {
        accessorKey: "national_id",
        header: "رقم الهوية",
        cell: ({ getValue }) => (
          <span dir="ltr" className="tabular text-muted-foreground">
            {getValue() as string}
          </span>
        ),
      },
      {
        accessorKey: "stage",
        header: "المرحلة",
        cell: ({ row }) => <StageBadge value={row.original.stage} />,
        meta: { className: "text-center" },
      },
      {
        id: "halaqa",
        accessorFn: (s) => s.halaqa_name ?? "",
        header: "الحلقة",
        sortFn: "arabic",
        cell: ({ row }) => row.original.halaqa_name ?? <span className="text-muted-foreground">بدون حلقة</span>,
      },
      {
        accessorKey: "guardian_phone",
        header: "هاتف ولي الأمر",
        enableSorting: false,
        cell: ({ getValue }) => (
          <span dir="ltr" className="tabular text-muted-foreground">
            {(getValue() as string | null) ?? "—"}
          </span>
        ),
      },
      {
        id: "attendance",
        accessorFn: (s) => attendanceRate(s) ?? -1,
        header: "الحضور",
        cell: ({ row }) => <AttendanceSummary student={row.original} />,
      },
      ...(mode === "supervisor"
        ? []
        : [
            {
              id: "actions",
              header: () => <span className="sr-only">إجراءات</span>,
              cell: ({ row }) => (
                <RowAction
                  courseId={courseId}
                  student={row.original}
                  mode={mode}
                  pendingRemoval={pending.has(row.original.student_id)}
                />
              ),
              enableSorting: false,
              meta: { className: "w-32 text-end" },
            } satisfies DataTableColumn<RosterStudent>,
          ]),
    ],
    [courseId, mode, pending],
  );

  return (
    <DataTable
      columns={columns}
      data={students}
      getRowId={(s) => s.student_id}
      empty={
        <Empty className="rounded-2xl border border-dashed bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">{mode === "supervisor" ? <SearchXIcon /> : <UsersRoundIcon />}</EmptyMedia>
            <EmptyTitle>{mode === "supervisor" ? "لا يوجد طلاب من مراحلك" : "لا يوجد طلاب في الدورة بعد"}</EmptyTitle>
            <EmptyDescription>
              {mode === "admin"
                ? "أضف طلاب المركز إلى الدورة باستخدام زر «إضافة طلاب»."
                : mode === "teacher"
                  ? "تضيف إدارة المركز الطلاب إلى الدورة."
                  : "يظهر هنا طلاب مراحلك المسجّلون في هذه الدورة."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      }
      renderMobileCard={(student) => (
        <article className="rounded-2xl bg-card p-4 shadow-soft ring-1 ring-border">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate font-semibold">{student.full_name}</h3>
              <p dir="ltr" className="tabular text-end text-sm text-muted-foreground">
                {student.national_id}
              </p>
            </div>
            <RowAction
              courseId={courseId}
              student={student}
              mode={mode}
              pendingRemoval={pending.has(student.student_id)}
            />
          </div>
          <dl className="mt-3 grid gap-2 border-t pt-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">الحلقة</dt>
              <dd className="truncate font-medium">{student.halaqa_name ?? "بدون حلقة"}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">المرحلة</dt>
              <dd>
                <StageBadge value={student.stage} />
              </dd>
            </div>
            {student.guardian_phone && (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">هاتف ولي الأمر</dt>
                <dd dir="ltr" className="tabular">
                  {student.guardian_phone}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-2 border-t pt-2">
              <dt className="text-muted-foreground">الحضور</dt>
              <dd>
                <AttendanceSummary student={student} />
              </dd>
            </div>
          </dl>
        </article>
      )}
    />
  );
}
