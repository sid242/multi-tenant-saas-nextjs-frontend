"use client";

import { useState } from "react";
import { FileTextIcon, PrinterIcon, ReceiptIcon } from "lucide-react";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { StatusBadge } from "@/components/molecules/status-badge";
import { DataTable, type DataTableColumn } from "@/components/organisms/data-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError } from "@/lib/api/errors";
import { formatDate, formatMinorCurrency } from "@/lib/format";

import { getPlatformInvoiceReceiptUrl } from "../api";
import { INVOICE_STATUS_META } from "../billing.constants";
import { usePlatformInvoices } from "../queries";
import type { Invoice } from "../schemas";

/** Renders the platform invoices table component. */
export function PlatformInvoicesTable({ tenantId }: { tenantId?: string }) {
  const [pagination, setPagination] = useState({ page: 1, pageSize: 15 });
  const { page, pageSize } = pagination;

  const { data, isLoading, error, refetch } = usePlatformInvoices({
    page,
    limit: pageSize,
    ...(tenantId ? { tenantId } : {}),
  });

  const rows = data?.items ?? [];
  const total = data?.total ?? 0;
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
      <CardContent>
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
