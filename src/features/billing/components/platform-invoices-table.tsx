"use client";

import { useMemo, useState } from "react";
import { FileTextIcon, PrinterIcon, ReceiptIcon, SearchIcon } from "lucide-react";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { StatusBadge } from "@/components/molecules/status-badge";
import { DataTable, type DataTableColumn } from "@/components/organisms/data-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Typography } from "@/components/ui/typography";
import { ApiError } from "@/lib/api/errors";
import { formatDate, formatMinorCurrency } from "@/lib/format";
import { useDebouncedValue } from "@/lib/hooks";

import { getPlatformInvoiceReceiptUrl } from "../api";
import { INVOICE_STATUS_META } from "../billing.constants";
import { usePlatformInvoices } from "../queries";
import type { Invoice } from "../schemas";

/** Renders the platform invoices table component. */
export function PlatformInvoicesTable({ tenantId }: { tenantId?: string }) {
  const [pagination, setPagination] = useState({ page: 1, pageSize: 15 });
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | Invoice["status"]>("ALL");
  const { page, pageSize } = pagination;
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 250);

  const { data, isLoading, error, refetch } = usePlatformInvoices({
    page,
    limit: pageSize,
    ...(tenantId ? { tenantId } : {}),
    ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const rows = useMemo(() => data?.items ?? [], [data?.items]);
  const total = data?.total ?? 0;
  const paidInvoicesCount = useMemo(() => rows.filter((i) => i.status === "PAID").length, [rows]);
  const openInvoicesCount = useMemo(
    () => rows.filter((i) => i.status === "OPEN" || i.status === "DRAFT").length,
    [rows],
  );
  const billedVolumeCents = useMemo(
    () => rows.reduce((sum, i) => sum + (i.totalCents ?? 0), 0),
    [rows],
  );
  const primaryCurrency = rows[0]?.currency ?? "INR";
  const forbidden = error instanceof ApiError && error.status === 403;

  const columns: DataTableColumn<Invoice>[] = [
    {
      id: "invoiceNumber",
      heading: "Invoice #",
      className: "font-mono text-xs font-semibold",
      cell: (inv) => (
        <span className="flex items-center gap-1.5">
          <FileTextIcon className="text-muted-foreground size-3.5" />
          {inv.invoiceNumber}
        </span>
      ),
    },
    ...(!tenantId
      ? [
          {
            id: "tenant",
            heading: "Workspace",
            cell: (inv: Invoice) =>
              inv.tenantName || inv.customerSnapshot?.name || inv.tenantId.slice(0, 8),
          },
        ]
      : []),
    {
      id: "period",
      heading: "Billing Period",
      className: "text-muted-foreground text-xs",
      cell: (inv) =>
        inv.billingPeriodStart
          ? `${formatDate(inv.billingPeriodStart)}${inv.billingPeriodEnd ? ` – ${formatDate(inv.billingPeriodEnd)}` : ""}`
          : formatDate(inv.createdAt),
    },
    {
      id: "amount",
      heading: "Total",
      className: "text-right font-semibold tabular-nums",
      cell: (inv) =>
        formatMinorCurrency(inv.totalCents ?? 0, inv.currency ?? "INR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
    },
    {
      id: "status",
      heading: "Status",
      cell: (inv) => {
        const meta = INVOICE_STATUS_META[inv.status as keyof typeof INVOICE_STATUS_META] ?? {
          label: inv.status,
          tone: "neutral" as const,
        };
        return <StatusBadge {...meta} />;
      },
    },
    {
      id: "paidAt",
      heading: "Paid Date",
      className: "text-muted-foreground text-xs",
      cell: (inv) => (inv.paidAt ? formatDate(inv.paidAt) : "—"),
    },
    {
      id: "actions",
      heading: "Actions",
      className: "text-right",
      cell: (inv) => (
        <Button asChild variant="outline" size="sm" title="View / Print Receipt">
          <a href={getPlatformInvoiceReceiptUrl(inv.id)} target="_blank" rel="noopener noreferrer">
            <PrinterIcon className="mr-1.5 size-3.5" />
            Print
          </a>
        </Button>
      ),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Platform Invoices</CardTitle>
        <CardDescription>
          {tenantId
            ? "Generated tax invoices and statements for this workspace."
            : "All GST-itemized invoices issued across workspaces."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!forbidden && !error && (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="bg-muted/30 rounded-xl border p-3">
                <Typography variant="help" className="font-mono uppercase">
                  Total Invoices
                </Typography>
                <div className="mt-1 text-xl font-bold tabular-nums">{total}</div>
              </div>
              <div className="bg-muted/30 rounded-xl border p-3">
                <Typography variant="help" className="font-mono uppercase">
                  Paid (Page)
                </Typography>
                <div className="text-success mt-1 text-xl font-bold tabular-nums">
                  {paidInvoicesCount}
                </div>
              </div>
              <div className="bg-muted/30 rounded-xl border p-3">
                <Typography variant="help" className="font-mono uppercase">
                  Open / Draft (Page)
                </Typography>
                <div className="text-warning mt-1 text-xl font-bold tabular-nums">
                  {openInvoicesCount}
                </div>
              </div>
              <div className="bg-muted/30 rounded-xl border p-3">
                <Typography variant="help" className="font-mono uppercase">
                  Invoiced Total (Page)
                </Typography>
                <div className="mt-1 text-xl font-bold tabular-nums">
                  {formatMinorCurrency(billedVolumeCents, primaryCurrency, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-52 flex-1 sm:max-w-xs">
                <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <Input
                  aria-label="Search invoices"
                  placeholder="Search invoice # or workspace…"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setPagination((curr) => ({ ...curr, page: 1 }));
                  }}
                  className="h-9 pl-9 text-xs"
                />
              </div>
              <Select
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value as "ALL" | Invoice["status"]);
                  setPagination((curr) => ({ ...curr, page: 1 }));
                }}
              >
                <SelectTrigger aria-label="Filter invoices by status" className="h-9 w-40 text-xs">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="PAID">Paid</SelectItem>
                  <SelectItem value="OPEN">Open</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="VOID">Void</SelectItem>
                  <SelectItem value="UNCOLLECTIBLE">Uncollectible</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}
        {forbidden ? (
          <AccessRestrictedState description="Your platform role does not allow viewing invoices." />
        ) : error ? (
          <ErrorState message="Could not load platform invoices." onRetry={() => void refetch()} />
        ) : (
          <DataTable
            label="Platform invoices"
            columns={columns}
            rows={rows}
            getRowId={(inv) => inv.id}
            loading={isLoading}
            emptyState={
              <EmptyState icon={<ReceiptIcon aria-hidden="true" />} title="No invoices found" />
            }
            pagination={{
              currentPage: page,
              pageSize,
              totalPages: Math.max(1, Math.ceil(total / pageSize)),
              totalItems: total,
              itemLabel: "invoices",
              onPageChange: (next) => setPagination({ page: next, pageSize }),
              onPageSizeChange: (limit) => setPagination({ page: 1, pageSize: limit }),
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}
