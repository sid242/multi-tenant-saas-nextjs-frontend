"use client";

import { Children, isValidElement, useMemo, useSyncExternalStore, type ReactNode } from "react";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { ColumnConfigDropdown } from "@/components/molecules/column-config-dropdown";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import {
  TablePagination,
  type TablePaginationProps,
} from "@/components/molecules/table-pagination";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Typography } from "@/components/ui/typography";
import { useTableColumns, type TableColumnDef, type UseTableColumnsReturn } from "@/lib/hooks";

function extractHeadingText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node).trim();
  if (Array.isArray(node)) {
    return node.map(extractHeadingText).filter(Boolean).join(" ").trim();
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return Children.toArray(node.props.children)
      .map(extractHeadingText)
      .filter(Boolean)
      .join(" ")
      .trim();
  }
  return "";
}

const mobileQuery = "(max-width: 767px)";
const subscribeToViewport = (notify: () => void) => {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};
const isMobileViewport = () => window.matchMedia(mobileQuery).matches;
const serverViewport = () => false;

export interface DataTableColumn<Row> {
  id: string;
  heading: ReactNode;
  /** Optional plain-text label used in the column customizer and mobile card labels. */
  label?: string;
  cell: (row: Row) => ReactNode;
  className?: string;
  sortable?: boolean;
  canHide?: boolean;
  defaultVisible?: boolean;
}

export interface DataTableSelection<Row> {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  canSelect?: (row: Row) => boolean;
  actions?: ReactNode;
}

export function DataTable<Row>({
  label,
  columns,
  rows,
  getRowId,
  loading,
  emptyState,
  pagination,
  sorting,
  selection,
  mobileCards = true,
  error,
  onRetry,
  restricted = false,
  tableId,
  tableColumns: externalTableColumns,
  enableColumnConfig,
}: {
  label: string;
  columns: DataTableColumn<Row>[];
  rows: Row[];
  getRowId: (row: Row) => string;
  loading: boolean;
  emptyState: ReactNode;
  pagination?: TablePaginationProps;
  sorting?: {
    columnId: string;
    direction: "asc" | "desc";
    onChange: (columnId: string, direction: "asc" | "desc") => void;
  };
  selection?: DataTableSelection<Row>;
  mobileCards?: boolean;
  error?: string;
  onRetry?: () => void;
  restricted?: boolean;
  /** Optional persistence key for column order & visibility. */
  tableId?: string;
  /** Optional external useTableColumns instance. */
  tableColumns?: UseTableColumnsReturn<string>;
  /** Set false to disable the column organizer trigger. Defaults to true when columns.length > 1. */
  enableColumnConfig?: boolean;
}) {
  const columnDefs = useMemo<TableColumnDef<string>[]>(
    () =>
      columns.map((col) => {
        const isAction = col.id === "actions" || col.id === "action";
        const headingText = extractHeadingText(col.heading);
        const fallbackLabel = isAction ? "Actions" : headingText || col.id;
        return {
          id: col.id,
          label: col.label ?? (headingText || fallbackLabel),
          canHide: col.canHide ?? !isAction,
          defaultVisible: col.defaultVisible ?? true,
        };
      }),
    [columns],
  );
  const internalTableColumns = useTableColumns<string>({
    columns: columnDefs,
    tableId,
  });
  const activeTableColumns = externalTableColumns ?? internalTableColumns;
  const showColumnConfig =
    (enableColumnConfig ?? true) && (columns.length > 1 || Boolean(externalTableColumns));

  const visibleColumns = useMemo(() => {
    if (externalTableColumns) return columns;
    const byId = new Map(columns.map((col) => [col.id, col]));
    return activeTableColumns.orderedVisibleColumns
      .map((id) => byId.get(id))
      .filter((col): col is DataTableColumn<Row> => Boolean(col));
  }, [columns, externalTableColumns, activeTableColumns.orderedVisibleColumns]);

  const actionColumnId = useMemo(() => {
    const explicit = visibleColumns.find((col) => col.id === "actions" || col.id === "action");
    return explicit?.id ?? visibleColumns[visibleColumns.length - 1]?.id;
  }, [visibleColumns]);

  const narrow = useSyncExternalStore(subscribeToViewport, isMobileViewport, serverViewport);
  const showCards = mobileCards && narrow;
  if (restricted)
    return (
      <AccessRestrictedState description="Your role does not allow access to these records." />
    );
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (!loading && rows.length === 0)
    return (
      <>
        {emptyState ?? (
          <EmptyState
            title="No matching records"
            description="Adjust the filters or add a record when available."
          />
        )}
      </>
    );
  const selected = new Set(selection?.selectedIds ?? []);
  const selectableIds = rows.filter((row) => selection?.canSelect?.(row) ?? true).map(getRowId);
  const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selected.has(id));
  const someSelected = selectableIds.some((id) => selected.has(id));
  function toggleRow(id: string, checked: boolean) {
    const next = new Set(selected);
    if (checked) next.add(id);
    else next.delete(id);
    selection?.onChange([...next]);
  }
  function togglePage(checked: boolean) {
    const next = new Set(selected);
    for (const id of selectableIds) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    selection?.onChange([...next]);
  }

  return (
    <div className="bg-card border-border/80 min-w-0 overflow-hidden rounded-2xl border shadow-xs">
      {selection && selected.size > 0 && (
        <div className="bg-muted/40 flex flex-wrap items-center justify-between gap-3 border-b p-3">
          <Typography variant="small" as="p" role="status" className="font-normal tabular-nums">
            {selected.size} selected
          </Typography>
          <div className="flex flex-wrap gap-2">
            {selection.actions}
            <Button type="button" variant="ghost" size="sm" onClick={() => selection.onChange([])}>
              Clear selection
            </Button>
          </div>
        </div>
      )}
      {showCards && (sorting || showColumnConfig) && (
        <div
          role="group"
          aria-label={`Sort and customize ${label}`}
          className="flex flex-wrap items-center justify-between gap-2 border-b p-3 md:hidden"
        >
          <div className="flex flex-wrap gap-2">
            {sorting &&
              visibleColumns
                .filter((column) => column.sortable)
                .map((column) => (
                  <Button
                    key={column.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-pressed={sorting.columnId === column.id}
                    onClick={() =>
                      sorting.onChange(
                        column.id,
                        sorting.columnId === column.id && sorting.direction === "asc"
                          ? "desc"
                          : "asc",
                      )
                    }
                  >
                    {column.heading}{" "}
                    {sorting.columnId === column.id
                      ? sorting.direction === "asc"
                        ? "↑"
                        : "↓"
                      : "↕"}
                  </Button>
                ))}
          </div>
          {showColumnConfig && (
            <ColumnConfigDropdown
              tableColumns={activeTableColumns}
              variant="outline"
              size="sm"
              align="end"
            />
          )}
        </div>
      )}
      {!showCards && (
        <div className="overflow-x-auto">
          <Table aria-label={label} aria-busy={loading}>
            <TableHeader>
              <TableRow>
                {selection && (
                  <TableHead className="w-12" scope="col">
                    <Checkbox
                      aria-label={`Select all ${label} on this page`}
                      disabled={loading || selectableIds.length === 0}
                      checked={allSelected || (someSelected ? "indeterminate" : false)}
                      onCheckedChange={(checked) => togglePage(checked === true)}
                    />
                  </TableHead>
                )}
                {visibleColumns.map((column) => {
                  const isActionTarget = showColumnConfig && column.id === actionColumnId;
                  const isDedicatedAction = column.id === "actions" || column.id === "action";
                  const headingContent =
                    column.sortable && sorting ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="-ml-3"
                        onClick={() =>
                          sorting.onChange(
                            column.id,
                            sorting.columnId === column.id && sorting.direction === "asc"
                              ? "desc"
                              : "asc",
                          )
                        }
                      >
                        {column.heading}
                        <span aria-hidden="true">
                          {sorting.columnId === column.id
                            ? sorting.direction === "asc"
                              ? "↑"
                              : "↓"
                            : "↕"}
                        </span>
                      </Button>
                    ) : (
                      column.heading
                    );

                  return (
                    <TableHead
                      key={column.id}
                      scope="col"
                      className={`text-muted-foreground text-xs font-medium tracking-wider uppercase ${column.className ?? ""}`}
                      aria-sort={
                        column.sortable && sorting?.columnId === column.id
                          ? sorting.direction === "asc"
                            ? "ascending"
                            : "descending"
                          : undefined
                      }
                    >
                      {isActionTarget ? (
                        <div
                          className={
                            isDedicatedAction
                              ? "flex items-center justify-end gap-1.5"
                              : "flex items-center justify-between gap-1.5"
                          }
                        >
                          {headingContent}
                          <ColumnConfigDropdown
                            tableColumns={activeTableColumns}
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-foreground hover:bg-muted size-7 shrink-0 cursor-pointer"
                            align="end"
                          />
                        </div>
                      ) : (
                        headingContent
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading
                ? Array.from({ length: 5 }, (_, index) => (
                    <TableRow key={index} aria-hidden="true">
                      {selection && (
                        <TableCell>
                          <Skeleton className="size-4" />
                        </TableCell>
                      )}
                      {visibleColumns.map((column) => (
                        <TableCell key={column.id}>
                          <Skeleton className="h-4 w-20" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : rows.map((row) => (
                    <TableRow key={getRowId(row)}>
                      {selection && (
                        <TableCell>
                          <Checkbox
                            aria-label={`Select row ${getRowId(row)}`}
                            checked={selected.has(getRowId(row))}
                            disabled={!(selection.canSelect?.(row) ?? true)}
                            onCheckedChange={(checked) =>
                              toggleRow(getRowId(row), checked === true)
                            }
                          />
                        </TableCell>
                      )}
                      {visibleColumns.map((column) => (
                        <TableCell key={column.id} className={column.className}>
                          {column.cell(row)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </div>
      )}
      {showCards && selection && (
        <div className="border-b p-3">
          <Checkbox
            aria-label="Select all rows on this page"
            checked={allSelected ? true : someSelected ? "indeterminate" : false}
            disabled={loading || selectableIds.length === 0}
            onCheckedChange={(checked) => togglePage(checked === true)}
          />
        </div>
      )}
      {showCards && (
        <div className="divide-border divide-y md:hidden" aria-label={label} aria-busy={loading}>
          {loading
            ? Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="m-4 h-32" />)
            : rows.map((row) => (
                <article key={getRowId(row)} className="space-y-3 p-4">
                  {selection && (
                    <Checkbox
                      aria-label={`Select row ${getRowId(row)}`}
                      checked={selected.has(getRowId(row))}
                      disabled={!(selection.canSelect?.(row) ?? true)}
                      onCheckedChange={(checked) => toggleRow(getRowId(row), checked === true)}
                    />
                  )}
                  <dl className="space-y-3">
                    {visibleColumns.map((column) => (
                      <div key={column.id} className="space-y-1">
                        <dt className="text-muted-foreground text-xs font-medium">
                          {column.label ?? column.heading}
                        </dt>
                        <dd className="text-sm break-words">{column.cell(row)}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              ))}
        </div>
      )}
      {loading && (
        <Typography variant="p" role="status" className="sr-only">
          Loading {label}
        </Typography>
      )}
      {!loading && pagination && <TablePagination {...pagination} />}
    </div>
  );
}
