"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreditCardIcon, ReceiptIcon, RotateCcwIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { AccessRestrictedState } from "@/components/molecules/access-restricted-state";
import { EmptyState } from "@/components/molecules/empty-state";
import { ErrorState } from "@/components/molecules/error-state";
import { ControlledInput, FormWrapper } from "@/components/molecules/forms";
import { StatusBadge } from "@/components/molecules/status-badge";
import { SubmitButton } from "@/components/molecules/submit-button";
import { DataTable, type DataTableColumn } from "@/components/organisms/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { hasPlatformPermission, usePlatformMe } from "@/features/platform";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { formatDate, formatMinorCurrency } from "@/lib/format";

import { useIssuePlatformRefund, usePlatformPayments } from "../queries";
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

const refundFormSchema = z.object({
  amountMajor: z.string().trim().min(1, "Amount is required"),
  reason: z.string().trim().min(3, "Reason must be at least 3 characters").max(500),
});
type RefundFormValues = z.infer<typeof refundFormSchema>;

function RefundDialog({
  payment,
  open,
  onOpenChange,
}: {
  payment: Payment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const issueRefund = useIssuePlatformRefund();
  const maxMajor = payment ? (payment.amountMinor / 100).toFixed(2) : "0.00";
  const methods = useForm<RefundFormValues>({
    resolver: zodResolver(refundFormSchema),
    values: {
      amountMajor: maxMajor,
      reason: "",
    },
  });

  const onSubmit = async (values: RefundFormValues) => {
    if (!payment) return;
    const parsed = Number.parseFloat(values.amountMajor);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      methods.setError("amountMajor", { message: "Enter a valid positive amount" });
      return;
    }
    const amountMinor = Math.round(parsed * 100);
    if (amountMinor > payment.amountMinor) {
      methods.setError("amountMajor", {
        message: `Cannot exceed ${formatMinorCurrency(payment.amountMinor, payment.currency)}`,
      });
      return;
    }
    try {
      await issueRefund.mutateAsync({
        paymentId: payment.id,
        input: {
          amountMinor: amountMinor === payment.amountMinor ? undefined : amountMinor,
          reason: values.reason,
        },
      });
      toast.success("Refund initiated successfully");
      onOpenChange(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Issue Payment Refund</DialogTitle>
          <DialogDescription>
            {payment
              ? `Refund ${payment.providerPaymentId || payment.id.slice(0, 8)} (${formatMinorCurrency(payment.amountMinor, payment.currency)}). Full refunds downgrade the workspace to Free.`
              : "Process a full or partial refund via Razorpay."}
          </DialogDescription>
        </DialogHeader>
        <FormWrapper methods={methods} onSubmit={onSubmit} className="space-y-4">
          <ControlledInput
            name="amountMajor"
            label={`Refund Amount (${payment?.currency ?? "INR"})`}
            type="number"
            step="0.01"
            min="0.01"
            required
          />
          <ControlledInput
            name="reason"
            label="Refund Reason"
            placeholder="e.g., Duplicate charge or customer cancellation"
            required
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={issueRefund.isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <SubmitButton pending={issueRefund.isPending}>Confirm Refund</SubmitButton>
          </DialogFooter>
        </FormWrapper>
      </DialogContent>
    </Dialog>
  );
}

/** Renders the platform payments & refunds table component. */
export function PlatformPaymentsTable({ tenantId }: { tenantId?: string }) {
  const [pagination, setPagination] = useState({ page: 1, pageSize: 15 });
  const [refundTarget, setRefundTarget] = useState<Payment | null>(null);
  const { page, pageSize } = pagination;
  const { data: staffMe } = usePlatformMe();
  const canManageBilling = hasPlatformPermission(staffMe, PLATFORM_PERMISSION_KEYS.BILLING_MANAGE);

  const { data, isLoading, error, refetch } = usePlatformPayments({
    page,
    limit: pageSize,
    ...(tenantId ? { tenantId } : {}),
  });

  const rows = data?.items ?? [];
  const total = data?.total ?? 0;
  const forbidden = error instanceof ApiError && error.status === 403;

  const columns: DataTableColumn<Payment>[] = [
    {
      id: "date",
      heading: "Date",
      cell: (payment) => formatDate(payment.paidAt || payment.createdAt),
    },
    ...(!tenantId
      ? [
          {
            id: "tenant",
            heading: "Workspace",
            cell: (payment: Payment) => (
              <div>
                <p className="font-medium">{payment.tenantName || payment.tenantId.slice(0, 8)}</p>
                {payment.tenantSlug ? (
                  <p className="text-muted-foreground font-mono text-xs">{payment.tenantSlug}</p>
                ) : null}
              </div>
            ),
          },
        ]
      : []),
    {
      id: "reference",
      heading: "Gateway Reference",
      className: "font-mono text-xs",
      cell: (payment) => (
        <div>
          <p>{payment.providerPaymentId || payment.providerOrderId || payment.id.slice(0, 8)}</p>
          {payment.providerPaymentId && payment.providerOrderId ? (
            <p className="text-muted-foreground">Order: {payment.providerOrderId}</p>
          ) : null}
        </div>
      ),
    },
    {
      id: "method",
      heading: "Method & Mode",
      cell: (payment) => (
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground flex items-center gap-1.5 text-xs capitalize">
            <CreditCardIcon aria-hidden="true" className="size-3.5" />
            {payment.paymentMethod || payment.provider}
          </span>
          {payment.mode ? (
            <Badge
              variant="outline"
              className={
                payment.mode === "test"
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-600 uppercase dark:text-amber-400"
                  : "uppercase"
              }
            >
              {payment.mode}
            </Badge>
          ) : null}
        </div>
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
    ...(canManageBilling
      ? [
          {
            id: "actions",
            heading: "Actions",
            className: "text-right",
            cell: (payment: Payment) => {
              const refundable =
                (payment.status === "PAID" || payment.status === "PARTIALLY_REFUNDED") &&
                Boolean(payment.providerPaymentId);
              if (!refundable) return null;
              return (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setRefundTarget(payment)}
                >
                  <RotateCcwIcon className="mr-1.5 size-3.5" />
                  Refund
                </Button>
              );
            },
          },
        ]
      : []),
  ];

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Platform Payments &amp; Refunds</CardTitle>
          <CardDescription>
            {tenantId
              ? "Razorpay and manual payment transactions for this workspace."
              : "Monitor all workspace transactions, gateway modes, and issue Razorpay refunds."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {forbidden ? (
            <AccessRestrictedState description="Your platform role does not allow viewing payments." />
          ) : error ? (
            <ErrorState
              message="Could not load platform payments."
              onRetry={() => void refetch()}
            />
          ) : (
            <DataTable
              label="Platform payments"
              columns={columns}
              rows={rows}
              getRowId={(payment) => payment.id}
              loading={isLoading}
              emptyState={
                <EmptyState
                  icon={<ReceiptIcon aria-hidden="true" />}
                  title="No payments recorded"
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

      <RefundDialog
        payment={refundTarget}
        open={Boolean(refundTarget)}
        onOpenChange={(open) => {
          if (!open) setRefundTarget(null);
        }}
      />
    </>
  );
}
