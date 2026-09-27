"use client";

import { PencilIcon, SearchXIcon, Trash2Icon, UsersRoundIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { formatNumber } from "@/lib/format";
import { deleteStudentAction } from "../actions";
import type { StudentListItem } from "../queries";
import { SponsorshipBadge } from "./sponsorship-badge";
import { StageBadge } from "./stage-badge";
import { StudentFormDialog } from "./student-form-dialog";

type StudentsTableProps = {
  students: StudentListItem[];
  halaqaOptions: { id: string; name: string }[];
  /** Admin can delete and edit national IDs; teachers cannot. */
  canDelete?: boolean;
  restricted?: boolean;
  /** Supervisors: no edit dialog or row actions. */
  readOnly?: boolean;
  showHalaqa?: boolean;
  isFiltered?: boolean;
};

function RowActions({
  student,
  canDelete,
  onEdit,
}: {
  student: StudentListItem;
  canDelete?: boolean;
  onEdit: (student: StudentListItem) => void;
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button variant="ghost" size="icon-sm" aria-label={`تعديل ${student.full_name}`} onClick={() => onEdit(student)}>
        <PencilIcon />
      </Button>
      {canDelete && (
        <ConfirmDialog
          title="حذف الطالب"
          description={
            <>
              سيتم حذف <strong className="text-foreground">{student.full_name}</strong> وحساب دخوله نهائياً. لا يمكن
              التراجع عن هذا الإجراء.
            </>
          }
          onConfirm={() => deleteStudentAction(student.id)}
          trigger={
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              aria-label={`حذف ${student.full_name}`}
            >
              <Trash2Icon />
            </Button>
          }
        />
      )}
    </div>
  );
}

export function StudentsTable({
  students,
  halaqaOptions,
  canDelete = false,
  restricted = false,
  readOnly = false,
  showHalaqa = true,
  isFiltered = false,
}: StudentsTableProps) {
  // One edit dialog for the whole table, opened by the row itself or its edit button.
  const [editing, setEditing] = useState<StudentListItem | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const openEditor = useCallback((student: StudentListItem) => {
    setEditing(student);
    setEditorOpen(true);
  }, []);

  const columns = useMemo<DataTableColumn<StudentListItem>[]>(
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
      ...(showHalaqa
        ? [
            {
              id: "halaqa",
              accessorFn: (s: StudentListItem) => s.halaqa?.name ?? "",
              header: "الحلقة",
              sortFn: "arabic",
              cell: ({ row }) => row.original.halaqa?.name ?? <span className="text-muted-foreground">بدون حلقة</span>,
            } satisfies DataTableColumn<StudentListItem>,
          ]
        : []),
      {
        accessorKey: "stage",
        header: "المرحلة",
        cell: ({ row }) => <StageBadge value={row.original.stage} />,
        meta: { className: "text-center" },
      },
      {
        accessorKey: "sponsorship",
        header: "الكفالة",
        cell: ({ row }) => <SponsorshipBadge value={row.original.sponsorship} />,
        meta: { className: "text-center" },
      },
      {
        id: "memorized_juz",
        accessorFn: (s) => Number(s.memorized_juz),
        header: "الحفظ (أجزاء)",
        cell: ({ getValue }) => <span className="tabular font-semibold">{formatNumber(getValue() as number)}</span>,
        meta: { className: "text-center" },
      },
      {
        accessorKey: "guardian_name",
        header: "ولي الأمر",
        sortFn: "arabic",
        cell: ({ row }) => row.original.guardian_name ?? <span className="text-muted-foreground">—</span>,
        meta: { className: "min-w-40" },
      },
      {
        accessorKey: "guardian_relation",
        header: "صلة القرابة",
        cell: ({ row }) => row.original.guardian_relation ?? <span className="text-muted-foreground">—</span>,
        meta: { className: "text-center" },
      },
      {
        accessorKey: "guardian_national_id",
        header: "هوية ولي الأمر",
        enableSorting: false,
        cell: ({ row }) =>
          row.original.guardian_national_id ? (
            <span dir="ltr" className="tabular text-muted-foreground">
              {row.original.guardian_national_id}
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      ...(readOnly
        ? []
        : [
            {
              id: "actions",
              header: () => <span className="sr-only">إجراءات</span>,
              cell: ({ row }) => <RowActions student={row.original} canDelete={canDelete} onEdit={openEditor} />,
              enableSorting: false,
              meta: { className: "w-24 text-end" },
            } satisfies DataTableColumn<StudentListItem>,
          ]),
    ],
    [canDelete, openEditor, readOnly, showHalaqa],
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
          <UsersRoundIcon />
        </EmptyMedia>
        <EmptyTitle>لا يوجد طلاب بعد</EmptyTitle>
        <EmptyDescription>
          {readOnly ? "يظهر هنا الطلاب فور تسجيلهم في المركز." : "أضف أول طالب باستخدام زر «طالب جديد»."}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );

  return (
    <>
      <DataTable
        columns={columns}
        data={students}
        getRowId={(s) => s.id}
        onRowClick={readOnly ? undefined : openEditor}
        empty={empty}
        renderMobileCard={(student) => (
          <article className="rounded-2xl bg-card p-4 shadow-soft ring-1 ring-border">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate font-semibold">{student.full_name}</h3>
                <p dir="ltr" className="tabular text-end text-sm text-muted-foreground">
                  {student.national_id}
                </p>
              </div>
              {!readOnly && <RowActions student={student} canDelete={canDelete} onEdit={openEditor} />}
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2 border-t pt-3 text-xs">
              {showHalaqa && (
                <div className="col-span-3 flex justify-between gap-2">
                  <dt className="text-muted-foreground">الحلقة</dt>
                  <dd className="truncate font-medium">{student.halaqa?.name ?? "بدون حلقة"}</dd>
                </div>
              )}
              <div className="col-span-3 flex items-center gap-2">
                <dt className="text-muted-foreground">المرحلة</dt>
                <dd>
                  <StageBadge value={student.stage} />
                </dd>
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <dt className="text-muted-foreground">الكفالة</dt>
                <dd>
                  <SponsorshipBadge value={student.sponsorship} />
                </dd>
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <dt className="text-muted-foreground">الحفظ</dt>
                <dd className="tabular font-semibold">{formatNumber(Number(student.memorized_juz))}</dd>
              </div>
              <div className="col-span-3 flex justify-between gap-2 border-t pt-2">
                <dt className="shrink-0 text-muted-foreground">ولي الأمر</dt>
                <dd className="min-w-0 text-end">
                  <span className="font-medium">{student.guardian_name ?? "—"}</span>
                  {student.guardian_relation && (
                    <span className="text-muted-foreground"> ({student.guardian_relation})</span>
                  )}
                  {student.guardian_national_id && (
                    <span dir="ltr" className="tabular block text-muted-foreground">
                      {student.guardian_national_id}
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </article>
        )}
      />
      {!readOnly && (
        <StudentFormDialog
          student={editing ?? undefined}
          open={editorOpen}
          onOpenChange={setEditorOpen}
          halaqaOptions={halaqaOptions}
          restricted={restricted}
        />
      )}
    </>
  );
}
