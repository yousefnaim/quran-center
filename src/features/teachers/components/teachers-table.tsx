"use client";

import { KeyRoundIcon, PencilIcon, Trash2Icon, UserRoundCheckIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ResetPasswordDialog } from "@/components/shared/reset-password-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { deleteTeacherAction, resetTeacherPasswordAction } from "../actions";
import type { TeacherOverview } from "../queries";
import { TeacherFormDialog } from "./teacher-form-dialog";

type Props = {
  teachers: TeacherOverview[];
  halaqaOptions: { id: string; name: string }[];
};

function TeacherActions({ teacher, onEdit }: { teacher: TeacherOverview; onEdit: (teacher: TeacherOverview) => void }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button variant="ghost" size="icon-sm" aria-label={`تعديل ${teacher.full_name}`} onClick={() => onEdit(teacher)}>
        <PencilIcon />
      </Button>
      <ResetPasswordDialog
        name={teacher.full_name}
        action={resetTeacherPasswordAction.bind(null, teacher.id)}
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label={`كلمة مرور جديدة لـ ${teacher.full_name}`}>
            <KeyRoundIcon />
          </Button>
        }
      />
      <ConfirmDialog
        title="حذف المحفّظ"
        description={
          <>
            سيتم حذف حساب <strong className="text-foreground">{teacher.full_name}</strong> وإلغاء إسناده من الحلقات.
            يبقى الطلاب في حلقاتهم.
          </>
        }
        onConfirm={() => deleteTeacherAction(teacher.id)}
        trigger={
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label={`حذف ${teacher.full_name}`}
          >
            <Trash2Icon />
          </Button>
        }
      />
    </div>
  );
}

function HalaqatList({ halaqat }: { halaqat: TeacherOverview["halaqat"] }) {
  if (halaqat.length === 0) return <span className="text-muted-foreground">غير مسند</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {halaqat.map((h) => (
        <Badge key={h.id} variant="secondary">
          {h.name}
        </Badge>
      ))}
    </div>
  );
}

export function TeachersTable({ teachers, halaqaOptions }: Props) {
  // One edit dialog for the whole table, opened by the row itself or its edit button.
  const [editing, setEditing] = useState<TeacherOverview | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const openEditor = useCallback((teacher: TeacherOverview) => {
    setEditing(teacher);
    setEditorOpen(true);
  }, []);

  const columns = useMemo<DataTableColumn<TeacherOverview>[]>(
    () => [
      {
        accessorKey: "full_name",
        header: "الاسم",
        sortFn: "arabic",
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="font-medium">{row.original.full_name}</span>
            {!row.original.is_active && <Badge variant="destructive">موقوف</Badge>}
          </div>
        ),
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
        accessorKey: "phone",
        header: "الهاتف",
        cell: ({ getValue }) => (
          <span dir="ltr" className="tabular text-muted-foreground">
            {(getValue() as string | null) ?? "—"}
          </span>
        ),
        enableSorting: false,
      },
      {
        id: "halaqat",
        header: "الحلقات",
        cell: ({ row }) => <HalaqatList halaqat={row.original.halaqat} />,
        enableSorting: false,
      },
      {
        accessorKey: "student_count",
        header: "الطلاب",
        cell: ({ getValue }) => (
          <Badge variant="secondary" className="tabular">
            {getValue() as number}
          </Badge>
        ),
        meta: { className: "text-center" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">إجراءات</span>,
        cell: ({ row }) => <TeacherActions teacher={row.original} onEdit={openEditor} />,
        enableSorting: false,
        meta: { className: "w-32 text-end" },
      },
    ],
    [openEditor],
  );

  return (
    <>
      <DataTable
        columns={columns}
        data={teachers}
        getRowId={(t) => t.id}
        onRowClick={openEditor}
        empty={
          <Empty className="rounded-2xl border border-dashed bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <UserRoundCheckIcon />
              </EmptyMedia>
              <EmptyTitle>لا يوجد محفّظون بعد</EmptyTitle>
              <EmptyDescription>أنشئ حساباً للمحفّظ برقم هويته وكلمة مرور.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        }
        renderMobileCard={(teacher) => (
          <article className="rounded-2xl bg-card p-4 shadow-soft ring-1 ring-border">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="flex items-center gap-2 font-semibold">
                  <span className="truncate">{teacher.full_name}</span>
                  {!teacher.is_active && <Badge variant="destructive">موقوف</Badge>}
                </h3>
                <p dir="ltr" className="tabular text-end text-sm text-muted-foreground">
                  {teacher.national_id}
                </p>
              </div>
              <TeacherActions teacher={teacher} onEdit={openEditor} />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t pt-3 text-xs">
              <HalaqatList halaqat={teacher.halaqat} />
              <span className="shrink-0 text-muted-foreground">
                <span className="tabular font-semibold text-foreground">{teacher.student_count}</span> طالب
              </span>
            </div>
          </article>
        )}
      />
      <TeacherFormDialog
        teacher={editing ?? undefined}
        open={editorOpen}
        onOpenChange={setEditorOpen}
        halaqaOptions={halaqaOptions}
      />
    </>
  );
}
