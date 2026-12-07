"use client";

import { useState } from "react";
import { CreditCardIcon, ReceiptIcon } from "lucide-react";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { StatusBadge } from "@/components/molecules/status-badge";
import { DataTable, type DataTableColumn } from "@/components/organisms/data-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError } from "@/lib/api/errors";
import { formatDate, formatMinorCurrency } from "@/lib/format";

import { useTenantPayments } from "../queries";
import type { Payment } from "../schemas";

const statuses = {
  PAID: { label: "Paid", tone: "success" },
  CAPTURED: { label: "Captured", tone: "success" },
  AUTHORIZED: { label: "Authorized", tone: "info" },
  CREATED: { label: "Pending", tone: "warning" },
  PENDING: { label: "Pending", tone: "warning" },
  FAILED: { label: "Failed", tone: "destructive" },
  REFUNDED: { label: "Refunded", tone: "neutral" },
  PARTIALLY_REFUNDED: { label: "Partially Refunded", tone: "neutral" },
} as const;

const columns: DataTableColumn<Payment>[] = [
  {
    id: "date",
    heading: "Date",
    cell: (payment) => formatDate(payment.paidAt || payment.createdAt),
  },
  {
    id: "reference",
    heading: "Gateway Reference",
    className: "font-mono text-xs",
    cell: (payment) => (
      <>
        <p>{payment.providerPaymentId || payment.providerOrderId || payment.id.slice(0, 8)}</p>
        {payment.providerPaymentId && payment.providerOrderId && (
          <p className="text-muted-foreground">Order: {payment.providerOrderId}</p>
        )}
      </>
    ),
  },
  {
    id: "method",
    heading: "Method",
    cell: (payment) => (
      <span className="text-muted-foreground flex items-center gap-1.5 capitalize">
        <CreditCardIcon aria-hidden="true" className="size-4" />
        {payment.paymentMethod || "Online (Razorpay)"}
      </span>
    ),
  },
  {
    id: "amount",
    heading: "Amount",
    className: "text-right font-semibold tabular-nums",
    cell: (payment) =>
      formatMinorCurrency(payment.amountMinor ?? 0, payment.currency ?? "INR", {
        maximumFractionDigits: 2,
      }),
  },
  {
    id: "status",
    heading: "Status",
    cell: (payment) => {
      const status = statuses[payment.status as keyof typeof statuses] ?? {
        label: payment.status ?? "Pending",
        tone: "neutral" as const,
      };
      return <StatusBadge {...status} />;
    },
  },
];

export function PaymentsTable() {
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10 });
  const { page, pageSize } = pagination;
  const { data, isLoading, error, refetch } = useTenantPayments({ page, limit: pageSize });
  const rows = data?.items ?? [];
  const total = data?.total ?? 0;
  const forbidden = error instanceof ApiError && error.status === 403;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment History</CardTitle>
        <CardDescription>Workspace transactions and their payment status.</CardDescription>
      </CardHeader>
      <CardContent>
        {forbidden ? (
          <AccessRestrictedState description="Your workspace role does not allow you to view payments." />
        ) : error ? (
          <ErrorState message="Could not load payment history." onRetry={() => void refetch()} />
        ) : (
          <DataTable
            label="Payment history"
            columns={columns}
            rows={rows}
            getRowId={(payment) => payment.id}
            loading={isLoading}
            emptyState={
              <EmptyState
                icon={<ReceiptIcon aria-hidden="true" />}
                title="No payments on file"
                action={
                  page > 1 ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setPagination({ page: 1, pageSize })}
                    >
                      Back to first page
                    </Button>
                  ) : undefined
                }
              />
            }
            pagination={{
              currentPage: page,
              pageSize,
              totalPages: Math.max(1, Math.ceil(total / pageSize)),
              totalItems: total,
              itemLabel: "payments",
              onPageChange: (next) => setPagination({ page: next, pageSize }),
              onPageSizeChange: (limit) => setPagination({ page: 1, pageSize: limit }),
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}
