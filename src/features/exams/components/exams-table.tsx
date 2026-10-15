"use client";

import { GraduationCapIcon, SearchXIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { formatDate } from "@/lib/format";
import { formatExamSubject } from "../format";
import type { CourseOption, ExamRecord } from "../types";
import { ExamScore, ExamStatusBadge } from "./exam-badges";
import { ExamRecordDialog } from "./exam-record-dialog";

type ExamsTableProps = {
  records: ExamRecord[];
  courses?: CourseOption[];
  /** Admin: rows open the record dialog. */
  editable?: boolean;
  showHalaqa?: boolean;
  isFiltered?: boolean;
};

const subjectOf = (r: ExamRecord) => formatExamSubject(r.type.scope, r);

function ExamDate({ record }: { record: ExamRecord }) {
  if (!record.exam_date) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="whitespace-nowrap">
      {record.status === "candidate" && <span className="text-muted-foreground">متوقع: </span>}
      {formatDate(record.exam_date)}
    </span>
  );
}

export function ExamsTable({
  records,
  courses = [],
  editable = false,
  showHalaqa = true,
  isFiltered = false,
}: ExamsTableProps) {
  const [editing, setEditing] = useState<ExamRecord | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const openEditor = useCallback((record: ExamRecord) => {
    setEditing(record);
    setEditorOpen(true);
  }, []);

  const columns = useMemo<DataTableColumn<ExamRecord>[]>(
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
        id: "student",
        accessorFn: (r) => r.student.full_name,
        header: "الطالب",
        sortFn: "arabic",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-medium">{row.original.student.full_name}</p>
            <p dir="ltr" className="tabular text-end text-xs text-muted-foreground">
              {row.original.student.national_id}
            </p>
          </div>
        ),
      },
      ...(showHalaqa
        ? [
            {
              id: "halaqa",
              accessorFn: (r: ExamRecord) => r.student.halaqa?.name ?? "",
              header: "الحلقة",
              sortFn: "arabic",
              cell: ({ row }) =>
                row.original.student.halaqa?.name ?? <span className="text-muted-foreground">بدون حلقة</span>,
            } satisfies DataTableColumn<ExamRecord>,
          ]
        : []),
      { id: "type", accessorFn: (r) => r.type.name, header: "الاختبار", sortFn: "arabic" },
      {
        id: "subject",
        accessorFn: subjectOf,
        header: "المقرّر",
        sortFn: "arabic",
        cell: ({ row }) => (
          <div className="min-w-0">
            <p>{subjectOf(row.original)}</p>
            {row.original.notes && (
              <p className="max-w-56 truncate text-xs text-muted-foreground" title={row.original.notes}>
                {row.original.notes}
              </p>
            )}
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "الحالة",
        cell: ({ row }) => <ExamStatusBadge status={row.original.status} />,
        meta: { className: "text-center" },
      },
      {
        id: "score",
        accessorFn: (r) => r.score ?? -1,
        header: "الدرجة",
        cell: ({ row }) => <ExamScore score={row.original.score} grade={row.original.grade} />,
        meta: { className: "text-center" },
      },
      {
        id: "date",
        accessorFn: (r) => r.exam_date ?? "",
        header: "التاريخ",
        cell: ({ row }) => <ExamDate record={row.original} />,
      },
    ],
    [showHalaqa],
  );

  const empty = isFiltered ? (
    <Empty className="rounded-2xl border border-dashed bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchXIcon />
        </EmptyMedia>
        <EmptyTitle>لا توجد نتائج مطابقة</EmptyTitle>
        <EmptyDescription>جرّب تعديل البحث أو إزالة الفلاتر.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  ) : (
    <Empty className="rounded-2xl border border-dashed bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <GraduationCapIcon />
        </EmptyMedia>
        <EmptyTitle>لا توجد اختبارات بعد</EmptyTitle>
        <EmptyDescription>
          {editable ? "رشّح أول الطلاب باستخدام زر «ترشيح طلاب»." : "تظهر هنا ترشيحات الطلاب ونتائجهم فور تسجيلها."}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );

  return (
    <>
      <DataTable
        columns={columns}
        data={records}
        getRowId={(r) => r.id}
        onRowClick={editable ? openEditor : undefined}
        empty={empty}
        renderMobileCard={(record) => (
          <article className="rounded-2xl bg-card p-4 shadow-soft ring-1 ring-border">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate font-semibold">{record.student.full_name}</h3>
                <p className="truncate text-xs text-muted-foreground">
                  {showHalaqa && `${record.student.halaqa?.name ?? "بدون حلقة"} · `}
                  {record.type.name}
                </p>
              </div>
              <ExamStatusBadge status={record.status} />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 border-t pt-3 text-xs">
              <div className="col-span-2 flex justify-between gap-2">
                <dt className="text-muted-foreground">المقرّر</dt>
                <dd className="truncate font-medium">{subjectOf(record)}</dd>
              </div>
              <div className="flex items-center gap-2">
                <dt className="text-muted-foreground">الدرجة</dt>
                <dd>
                  <ExamScore score={record.score} grade={record.grade} />
                </dd>
              </div>
              <div className="flex items-center justify-end gap-2">
                <dt className="sr-only">التاريخ</dt>
                <dd>
                  <ExamDate record={record} />
                </dd>
              </div>
            </dl>
            {record.notes && <p className="mt-2 border-t pt-2 text-xs text-muted-foreground">{record.notes}</p>}
          </article>
        )}
      />
      {editable && (
        <ExamRecordDialog record={editing} courses={courses} open={editorOpen} onOpenChange={setEditorOpen} />
      )}
    </>
  );
}
