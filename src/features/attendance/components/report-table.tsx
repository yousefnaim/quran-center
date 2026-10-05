"use client";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ROLE_LABELS } from "@/lib/labels";
import { MARKS, MARK_LABELS } from "../schemas";
import { summarizeAttendance } from "../model";
type Row = ReturnType<typeof summarizeAttendance>[number];
const columns: DataTableColumn<Row>[] = [
  { accessorKey: "fullName", header: "الاسم", sortFn: "arabic" },
  {
    accessorKey: "nationalId",
    header: "رقم الهوية",
    cell: ({ row }) => (
      <span className="tabular" dir="ltr">
        {row.original.nationalId}
      </span>
    ),
  },
  { accessorKey: "role", header: "الدور", cell: ({ row }) => ROLE_LABELS[row.original.role] },
  ...MARKS.map((mark) => ({ accessorKey: mark, header: MARK_LABELS[mark] })),
];
export function AttendanceReportTable({ rows }: { rows: Row[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      getRowId={(r) => `${r.role}:${r.id}`}
      empty={
        <p className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          لا توجد سجلات مكتملة مطابقة للفلاتر.
        </p>
      }
      renderMobileCard={(r) => (
        <div className="rounded-xl border bg-card p-4">
          <p className="font-semibold">{r.fullName}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {ROLE_LABELS[r.role]} ·{" "}
            <span className="tabular" dir="ltr">
              {r.nationalId}
            </span>
          </p>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {MARKS.map((s) => (
              <div key={s} className="rounded-lg bg-muted p-2 text-center text-xs">
                {MARK_LABELS[s]}
                <p className="tabular mt-1 font-bold">{r[s]}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    />
  );
}
