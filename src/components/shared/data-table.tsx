"use client";

import {
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
  type SortFn,
} from "@tanstack/react-table";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

const arabicCollator = new Intl.Collator("ar", { numeric: true, sensitivity: "base" });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sortArabic: SortFn<any, any> = (a, b, columnId) =>
  arabicCollator.compare(String(a.getValue(columnId) ?? ""), String(b.getValue(columnId) ?? ""));

/** Features shared by every data table in the app (module scope keeps them stable). */
export const dataTableFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: { arabic: sortArabic },
  columnMeta: {} as { className?: string },
});

export type DataTableFeatures = typeof dataTableFeatures;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DataTableColumn<T extends RowData> = ColumnDef<DataTableFeatures, T, any>;

type DataTableProps<T extends RowData> = {
  /** Must be referentially stable (module scope or useMemo). */
  columns: DataTableColumn<T>[];
  data: T[];
  /** Card rendering for small screens; the table is shown from `md` up. */
  renderMobileCard?: (row: T) => React.ReactNode;
  empty?: React.ReactNode;
  pageSize?: number;
  getRowId?: (row: T) => string;
  /** Makes rows (and mobile cards) open something on click or Enter, e.g. the edit dialog. */
  onRowClick?: (row: T) => void;
};

const INTERACTIVE = "button, a, input, select, textarea, label, [role=button], [role=menuitem], [role=checkbox]";

/** Click/keyboard props for an activatable row; ignores clicks meant for controls inside it. */
function rowActivation<T>(row: T, onRowClick?: (row: T) => void) {
  if (!onRowClick) return {};
  return {
    tabIndex: 0,
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      const target = event.target as HTMLElement;
      // Dialogs opened from a row are portaled: their events bubble through React but live outside the row.
      if (!event.currentTarget.contains(target) || target.closest(INTERACTIVE)) return;
      if (window.getSelection()?.toString()) return; // the user is selecting text
      onRowClick(row);
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      onRowClick(row);
    },
  };
}

/** Sortable, paginated table with a card layout on phones. */
export function DataTable<T extends RowData>({
  columns,
  data,
  renderMobileCard,
  empty,
  pageSize = 25,
  getRowId,
  onRowClick,
}: DataTableProps<T>) {
  const table = useTable({
    features: dataTableFeatures,
    columns,
    data,
    getRowId: getRowId ? (row) => getRowId(row) : undefined,
    initialState: { pagination: { pageIndex: 0, pageSize } },
    enableSortingRemoval: true,
  });

  if (data.length === 0) return <>{empty}</>;

  const { pageIndex } = table.state.pagination;
  const pageCount = table.getPageCount();
  const rows = table.getRowModel().rows;

  return (
    <div className="space-y-4">
      <div className="hidden overflow-hidden rounded-2xl bg-card shadow-soft ring-1 ring-border md:block">
        <Table>
          <TableHeader className="bg-muted/60">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  const SortIcon = sorted === "asc" ? ArrowUpIcon : sorted === "desc" ? ArrowDownIcon : ArrowUpDownIcon;
                  return (
                    <TableHead
                      key={header.id}
                      className={cn("h-11 font-semibold first:ps-5 last:pe-5", header.column.columnDef.meta?.className)}
                      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1.5 rounded-md hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          <table.FlexRender header={header} />
                          <SortIcon className={cn("size-3.5", !sorted && "opacity-40")} aria-hidden />
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.id}
                {...rowActivation(row.original, onRowClick)}
                className={cn(
                  onRowClick &&
                    "cursor-pointer focus-visible:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                )}
              >
                {row.getAllCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn("py-3 first:ps-5 last:pe-5", cell.column.columnDef.meta?.className)}
                  >
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {renderMobileCard && (
        <ul className="grid gap-3 md:hidden">
          {rows.map((row) => (
            <li
              key={row.id}
              {...rowActivation(row.original, onRowClick)}
              className={cn(
                onRowClick &&
                  "cursor-pointer rounded-2xl transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.99]",
              )}
            >
              {renderMobileCard(row.original)}
            </li>
          ))}
        </ul>
      )}

      {pageCount > 1 && (
        <nav className="flex items-center justify-between gap-3 text-sm" aria-label="التنقل بين الصفحات">
          <p className="text-muted-foreground">
            صفحة <span className="tabular font-semibold text-foreground">{pageIndex + 1}</span> من{" "}
            <span className="tabular font-semibold text-foreground">{pageCount}</span> ·{" "}
            <span className="tabular">{data.length}</span> سجل
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronRightIcon data-icon="inline-start" />
              السابق
            </Button>
            <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
              التالي
              <ChevronLeftIcon data-icon="inline-end" />
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}
