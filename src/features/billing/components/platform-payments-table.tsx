"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreditCardIcon, ReceiptIcon, RotateCcwIcon, SearchIcon } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Typography } from "@/components/ui/typography";
import { PLATFORM_PERMISSION_KEYS } from "@/config/permissions";
import { hasPlatformPermission, usePlatformMe } from "@/features/platform";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { formatDate, formatMinorCurrency } from "@/lib/format";
import { useDebouncedValue } from "@/lib/hooks";

import { PAYMENT_STATUS_META } from "../billing.constants";
import { useIssuePlatformRefund, usePlatformPayments } from "../queries";
import type { Payment } from "../schemas";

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
  const available = payment?.remainingRefundableMinor ?? payment?.amountMinor ?? 0;
  const maxMajor = (available / 100).toFixed(2);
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
    if (amountMinor > available) {
      methods.setError("amountMajor", {
        message: `Cannot exceed ${formatMinorCurrency(available, payment.currency)}`,
      });
      return;
    }
    try {
      await issueRefund.mutateAsync({
        paymentId: payment.id,
        input: {
          amountMinor,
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
              ? `Refund ${payment.providerPaymentId || payment.id.slice(0, 8)} (${formatMinorCurrency(available, payment.currency)} available). Completed full refunds downgrade the workspace to Free.`
              : "Process a full or partial refund via Razorpay."}
          </DialogDescription>
        </DialogHeader>
        <FormWrapper methods={methods} onSubmit={onSubmit} className="space-y-4">
          <ControlledInput
            name="amountMajor"
            label={`Refund Amount (${payment?.currency ?? "INR"})`}
            type="number"
            step="0.01"
            max={maxMajor}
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
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modeFilter, setModeFilter] = useState<"ALL" | "live" | "test">("ALL");
  const [refundTarget, setRefundTarget] = useState<Payment | null>(null);
  const { page, pageSize } = pagination;
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 250);
  const { data: staffMe } = usePlatformMe();
  const canManageBilling = hasPlatformPermission(staffMe, PLATFORM_PERMISSION_KEYS.BILLING_MANAGE);

  const { data, isLoading, error, refetch } = usePlatformPayments({
    page,
    limit: pageSize,
    ...(tenantId ? { tenantId } : {}),
    ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const allRows = useMemo(() => data?.items ?? [], [data?.items]);
  const rows = useMemo(
    () => (modeFilter === "ALL" ? allRows : allRows.filter((p) => p.mode === modeFilter)),
    [allRows, modeFilter],
  );
  const total = data?.total ?? 0;
  const paidCount = useMemo(() => rows.filter((p) => p.status === "PAID").length, [rows]);
  const failedOrRefundedCount = useMemo(
    () =>
      rows.filter((p) => ["FAILED", "REFUNDED", "PARTIALLY_REFUNDED"].includes(p.status ?? ""))
        .length,
    [rows],
  );
  const paidVolumeMinor = useMemo(
    () => rows.filter((p) => p.status === "PAID").reduce((sum, p) => sum + (p.amountMinor ?? 0), 0),
    [rows],
  );
  const primaryCurrency = rows[0]?.currency ?? "INR";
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
                  ? "border-warning/40 bg-warning/10 text-warning dark:text-warning uppercase"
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
        const status = PAYMENT_STATUS_META[payment.status as keyof typeof PAYMENT_STATUS_META] ?? {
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
                (payment.remainingRefundableMinor ?? payment.amountMinor) > 0 &&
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
        <CardContent className="space-y-4">
          {!forbidden && !error && (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="bg-muted/30 rounded-xl border p-3">
                  <Typography variant="help" className="font-mono uppercase">
                    Total Payments
                  </Typography>
                  <div className="mt-1 text-xl font-bold tabular-nums">{total}</div>
                </div>
                <div className="bg-muted/30 rounded-xl border p-3">
                  <Typography variant="help" className="font-mono uppercase">
                    Paid (Page)
                  </Typography>
                  <div className="text-success mt-1 text-xl font-bold tabular-nums">
                    {paidCount}
                  </div>
                </div>
                <div className="bg-muted/30 rounded-xl border p-3">
                  <Typography variant="help" className="font-mono uppercase">
                    Paid Volume (Page)
                  </Typography>
                  <div className="mt-1 text-xl font-bold tabular-nums">
                    {formatMinorCurrency(paidVolumeMinor, primaryCurrency, {
                      maximumFractionDigits: 2,
                    })}
                  </div>
                </div>
                <div className="bg-muted/30 rounded-xl border p-3">
                  <Typography variant="help" className="font-mono uppercase">
                    Refunded / Failed (Page)
                  </Typography>
                  <div className="text-warning mt-1 text-xl font-bold tabular-nums">
                    {failedOrRefundedCount}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-52 flex-1 sm:max-w-xs">
                  <SearchIcon className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <Input
                    aria-label="Search payments"
                    placeholder="Search workspace, payment or order ID…"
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
                    setStatusFilter(value);
                    setPagination((curr) => ({ ...curr, page: 1 }));
                  }}
                >
                  <SelectTrigger
                    aria-label="Filter payments by status"
                    className="h-9 w-44 text-xs"
                  >
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Statuses</SelectItem>
                    <SelectItem value="PAID">Paid</SelectItem>
                    <SelectItem value="CREATED">Created / Pending</SelectItem>
                    <SelectItem value="FAILED">Failed</SelectItem>
                    <SelectItem value="PARTIALLY_REFUNDED">Partially Refunded</SelectItem>
                    <SelectItem value="REFUNDED">Refunded</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={modeFilter}
                  onValueChange={(value) => setModeFilter(value as "ALL" | "live" | "test")}
                >
                  <SelectTrigger
                    aria-label="Filter payments by gateway mode"
                    className="h-9 w-36 text-xs"
                  >
                    <SelectValue placeholder="All Modes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Modes</SelectItem>
                    <SelectItem value="live">Live Mode</SelectItem>
                    <SelectItem value="test">Test Mode</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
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
