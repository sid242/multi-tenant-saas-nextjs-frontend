"use client";

import { useSyncExternalStore, type ReactNode } from "react";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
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
  cell: (row: Row) => ReactNode;
  className?: string;
  sortable?: boolean;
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
}) {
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
          <p role="status" className="text-sm tabular-nums">
            {selected.size} selected
          </p>
          <div className="flex flex-wrap gap-2">
            {selection.actions}
            <Button type="button" variant="ghost" size="sm" onClick={() => selection.onChange([])}>
              Clear selection
            </Button>
          </div>
        </div>
      )}
      {showCards && sorting && (
        <div
          role="group"
          aria-label={`Sort ${label}`}
          className="flex flex-wrap gap-2 border-b p-3 md:hidden"
        >
          {columns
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
                    sorting.columnId === column.id && sorting.direction === "asc" ? "desc" : "asc",
                  )
                }
              >
                {column.heading}{" "}
                {sorting.columnId === column.id ? (sorting.direction === "asc" ? "↑" : "↓") : "↕"}
              </Button>
            ))}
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
                {columns.map((column) => (
                  <TableHead
                    key={column.id}
                    scope="col"
                    className={column.className}
                    aria-sort={
                      column.sortable && sorting?.columnId === column.id
                        ? sorting.direction === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                  >
                    {column.sortable && sorting ? (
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
                    )}
                  </TableHead>
                ))}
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
                      {columns.map((column) => (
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
                      {columns.map((column) => (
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
                    {columns.map((column) => (
                      <div key={column.id} className="space-y-1">
                        <dt className="text-muted-foreground text-xs font-medium">
                          {column.heading}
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
        <p role="status" className="sr-only">
          Loading {label}
        </p>
      )}
      {!loading && pagination && <TablePagination {...pagination} />}
    </div>
  );
}
