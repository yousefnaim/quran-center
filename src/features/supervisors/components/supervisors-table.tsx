"use client";

import { EyeIcon, KeyRoundIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ResetPasswordDialog } from "@/components/shared/reset-password-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { STAGE_LABELS } from "@/lib/labels";
import { deleteSupervisorAction, resetSupervisorPasswordAction } from "../actions";
import type { SupervisorOverview } from "../queries";
import { SupervisorFormDialog } from "./supervisor-form-dialog";

function SupervisorActions({
  supervisor,
  onEdit,
}: {
  supervisor: SupervisorOverview;
  onEdit: (supervisor: SupervisorOverview) => void;
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`تعديل ${supervisor.full_name}`}
        onClick={() => onEdit(supervisor)}
      >
        <PencilIcon />
      </Button>
      <ResetPasswordDialog
        name={supervisor.full_name}
        action={resetSupervisorPasswordAction.bind(null, supervisor.id)}
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label={`كلمة مرور جديدة لـ ${supervisor.full_name}`}>
            <KeyRoundIcon />
          </Button>
        }
      />
      <ConfirmDialog
        title="حذف المشرف"
        description={
          <>
            سيتم حذف حساب <strong className="text-foreground">{supervisor.full_name}</strong> نهائياً. لا تتأثر بيانات
            الطلاب.
          </>
        }
        onConfirm={() => deleteSupervisorAction(supervisor.id)}
        trigger={
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label={`حذف ${supervisor.full_name}`}
          >
            <Trash2Icon />
          </Button>
        }
      />
    </div>
  );
}

function StagesList({ stages }: { stages: SupervisorOverview["stages"] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {stages.map((stage) => (
        <Badge key={stage} variant="gold">
          {STAGE_LABELS[stage]}
        </Badge>
      ))}
    </div>
  );
}

export function SupervisorsTable({ supervisors }: { supervisors: SupervisorOverview[] }) {
  // One edit dialog for the whole table, opened by the row itself or its edit button.
  const [editing, setEditing] = useState<SupervisorOverview | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const openEditor = useCallback((supervisor: SupervisorOverview) => {
    setEditing(supervisor);
    setEditorOpen(true);
  }, []);

  const columns = useMemo<DataTableColumn<SupervisorOverview>[]>(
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
        id: "stages",
        header: "المراحل",
        cell: ({ row }) => <StagesList stages={row.original.stages} />,
        enableSorting: false,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">إجراءات</span>,
        cell: ({ row }) => <SupervisorActions supervisor={row.original} onEdit={openEditor} />,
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
        data={supervisors}
        getRowId={(s) => s.id}
        onRowClick={openEditor}
        empty={
          <Empty className="rounded-2xl border border-dashed bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <EyeIcon />
              </EmptyMedia>
              <EmptyTitle>لا يوجد مشرفون بعد</EmptyTitle>
              <EmptyDescription>أنشئ حساب مشرف وحدّد المراحل التي يتابعها.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        }
        renderMobileCard={(supervisor) => (
          <article className="rounded-2xl bg-card p-4 shadow-soft ring-1 ring-border">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="flex items-center gap-2 font-semibold">
                  <span className="truncate">{supervisor.full_name}</span>
                  {!supervisor.is_active && <Badge variant="destructive">موقوف</Badge>}
                </h3>
                <p dir="ltr" className="tabular text-end text-sm text-muted-foreground">
                  {supervisor.national_id}
                </p>
              </div>
              <SupervisorActions supervisor={supervisor} onEdit={openEditor} />
            </div>
            <div className="mt-3 border-t pt-3">
              <StagesList stages={supervisor.stages} />
            </div>
          </article>
        )}
      />
      <SupervisorFormDialog supervisor={editing ?? undefined} open={editorOpen} onOpenChange={setEditorOpen} />
    </>
  );
}
