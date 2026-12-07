import { type ReactNode } from "react";

import {
  TablePagination,
  type TablePaginationProps,
} from "@/components/molecules/table-pagination";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface DataTableColumn<Row> {
  id: string;
  heading: ReactNode;
  cell: (row: Row) => ReactNode;
  className?: string;
}

export function DataTable<Row>({
  label,
  columns,
  rows,
  getRowId,
  loading,
  emptyState,
  pagination,
}: {
  label: string;
  columns: DataTableColumn<Row>[];
  rows: Row[];
  getRowId: (row: Row) => string;
  loading: boolean;
  emptyState: ReactNode;
  pagination?: TablePaginationProps;
}) {
  if (!loading && rows.length === 0) return <>{emptyState}</>;

  return (
    <div className="bg-card border-border/80 min-w-0 overflow-hidden rounded-2xl border shadow-xs">
      <Table aria-label={label} aria-busy={loading}>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column.id} scope="col" className={column.className}>
                {column.heading}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading
            ? Array.from({ length: 5 }, (_, index) => (
                <TableRow key={index} aria-hidden="true">
                  {columns.map((column) => (
                    <TableCell key={column.id}>
                      <Skeleton className="h-4 w-20" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            : rows.map((row) => (
                <TableRow key={getRowId(row)}>
                  {columns.map((column) => (
                    <TableCell key={column.id} className={column.className}>
                      {column.cell(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
        </TableBody>
      </Table>
      {loading && (
        <p role="status" className="sr-only">
          Loading {label}
        </p>
      )}
      {!loading && pagination && <TablePagination {...pagination} />}
    </div>
  );
}
